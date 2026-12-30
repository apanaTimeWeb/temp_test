// RESPONSIBILITY: Transactional SQL write repository for locker create, allot, release, and lost-key (Rule 75).
// FLOW: ManagerLockersManagementService -> ManagerLockersManagementRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { MANAGER_LOCKERS_EVENTS } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';
import {
  ManagerLockersManagementConflictException,
  ManagerLockersManagementForbiddenException,
  ManagerLockersManagementNotFoundException,
  ManagerLockersManagementValidationException,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';
import {
  recordLockerAuditAndOutbox,
  toLockerUuidOrNull,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management-audit.helper.js';
import { ManagerLockersManagementRepositoryBase } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management-base.repository.js';
import {
  executeReportLostKeyTx,
  type LockedLockerRow,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management-lost-key.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerLockerItemDomain } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';
import type {
  ManagerLockerActorContext,
  ManagerLockerAllotInput,
  ManagerLockerCreateInput,
  ManagerLockerLostKeyInput,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-types/manager-lockers-management.types.js';

@Injectable()
export class ManagerLockersManagementRepository extends ManagerLockersManagementRepositoryBase {
  async createLocker(manager: EntityManager, libraryId: string, input: ManagerLockerCreateInput, actor: ManagerLockerActorContext): Promise<ManagerLockerItemDomain> {
    const branchId = input.branchId?.trim() || null;
    if (!branchId) throw new ManagerLockersManagementValidationException('Explicit branchId is required for locker creation');
    if (actor.actorBranchId && branchId !== actor.actorBranchId) throw new ManagerLockersManagementForbiddenException('Cross-branch access denied');

    const existing = (await manager.query(
      `SELECT id FROM public.admin_lockers WHERE library_id = $1::uuid AND branch_id = $2::uuid AND UPPER(locker_code) = $3 AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId, input.lockerCode],
    )) as Array<{ id: string }>;
    if (existing[0]) throw new ManagerLockersManagementConflictException(`Locker ${input.lockerCode} already exists`);

    const resolvedKeyNumber = input.keyNumber?.trim() || `KEY-${input.lockerCode}`;
    const dupKey = (await manager.query(
      `SELECT id FROM public.admin_lockers
        WHERE library_id = $1::uuid AND branch_id = $2::uuid
          AND UPPER(BTRIM(COALESCE(key_number, ''))) = UPPER($3)
          AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, branchId, resolvedKeyNumber],
    )) as Array<{ id: string }>;
    if (dupKey[0]) {
      throw new ManagerLockersManagementConflictException(`Key number ${resolvedKeyNumber} is already assigned to another locker in this branch`);
    }

    // Enforce optional branch locker_capacity limit atomically (0 = no hard cap).
    await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`lib_quota:${libraryId.toLowerCase()}:LOCKERS`]);
    const capRows = (await manager.query(
      `SELECT COALESCE(locker_capacity, 0)::int AS locker_capacity,
              (SELECT COUNT(*)::int FROM public.admin_lockers l WHERE l.library_id = $1::uuid AND l.branch_id = $2::uuid AND l.deleted_at IS NULL) AS current_count
         FROM public.admin_branch_settings
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ locker_capacity: number; current_count: number }>;
    const maxCap = Number(capRows[0]?.locker_capacity ?? 0);
    const currentCount = Number(capRows[0]?.current_count ?? 0);
    if (maxCap > 0 && currentCount + 1 > maxCap) {
      throw new ManagerLockersManagementConflictException(`Branch locker capacity limit (${maxCap}) reached.`);
    }

    const lockerId = randomUUID();
    await manager.query(
      `INSERT INTO public.admin_lockers (id, library_id, branch_id, locker_code, status, key_number)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::public.admin_lockers_status_enum, $6)`,
      [lockerId, libraryId, branchId, input.lockerCode, input.status, resolvedKeyNumber],
    );
    await recordLockerAuditAndOutbox(manager, {
      actor, libraryId, resourceId: lockerId, operation: 'LOCKER_CREATED',
      detail: `Created locker ${input.lockerCode}`, oldValue: {}, newValue: { lockerCode: input.lockerCode, status: input.status, branchId },
      outboxEvents: [{ eventType: MANAGER_LOCKERS_EVENTS.CREATED, aggregateId: lockerId, payload: { branchId, lockerCode: input.lockerCode, status: input.status } }],
    });
    return this.getById(manager, libraryId, lockerId, actor);
  }

  async allotLocker(manager: EntityManager, libraryId: string, lockerId: string, input: ManagerLockerAllotInput, actor: ManagerLockerActorContext): Promise<ManagerLockerItemDomain> {
    const locker = await this.lockLocker(manager, libraryId, lockerId, actor);
    if (locker.status !== 'FREE') throw new ManagerLockersManagementConflictException('Locker is already allotted or under maintenance');

    const memberRows = (await manager.query(
      `SELECT id, locker_id, status::text AS status FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, locker.branch_id, input.memberId],
    )) as Array<{ id: string; locker_id: string | null; status?: string }>;
    if (!memberRows[0]) throw new ManagerLockersManagementNotFoundException('Member not found in locker branch');
    if (String(memberRows[0].status ?? '').toUpperCase() !== 'ACTIVE') {
      throw new ManagerLockersManagementConflictException('Only ACTIVE members can be allotted a locker');
    }
    if (memberRows[0].locker_id) throw new ManagerLockersManagementConflictException('Member already has an allotted locker');

    const actorUuid = toLockerUuidOrNull(actor.actorId);
    let actorDisplayName = 'Manager';
    if (actorUuid) {
      const userRows = (await manager.query(
        `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), ''), 'Manager') AS display_name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
        [actorUuid],
      )) as Array<{ display_name?: string }>;
      actorDisplayName = String(userRows[0]?.display_name ?? '').trim() || 'Manager';
    }

    const nextKeyNumber = input.keyNumber?.trim() || null;
    if (nextKeyNumber) {
      const dupKey = (await manager.query(
        `SELECT id FROM public.admin_lockers
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id <> $3::uuid
            AND UPPER(BTRIM(COALESCE(key_number, ''))) = UPPER($4)
            AND deleted_at IS NULL
          LIMIT 1`,
        [libraryId, locker.branch_id, lockerId, nextKeyNumber],
      )) as Array<{ id: string }>;
      if (dupKey[0]) {
        throw new ManagerLockersManagementConflictException(`Key number ${nextKeyNumber} is already assigned to another locker in this branch`);
      }
    }

    await manager.query(
      `UPDATE public.admin_lockers
          SET status = 'OCCUPIED'::public.admin_lockers_status_enum, allotted_member_id = $3::uuid,
              allotted_by_staff_id = $4::uuid, allotted_by_manager = $5, allotted_date = $6::date, expiry_date = $7::date,
              key_number = COALESCE($8, key_number), lost_key_reported = false, lost_key_fine_minor = 0,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $9::uuid AND deleted_at IS NULL`,
      [libraryId, locker.branch_id, input.memberId, actorUuid, actorDisplayName, input.businessDate, input.expiryDate, nextKeyNumber, lockerId],
    );
    await manager.query(
      `UPDATE public.admin_members SET locker_id = $3::uuid, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, locker.branch_id, lockerId, input.memberId],
    );
    await recordLockerAuditAndOutbox(manager, {
      actor, libraryId, resourceId: lockerId, operation: 'LOCKER_ALLOTTED',
      detail: `Allotted locker to member ${input.memberId}`, oldValue: { status: locker.status },
      newValue: { status: 'OCCUPIED', memberId: input.memberId, allottedDate: input.businessDate },
      outboxEvents: [{ eventType: MANAGER_LOCKERS_EVENTS.UPDATED, aggregateId: lockerId, payload: { branchId: locker.branch_id, status: 'OCCUPIED', memberId: input.memberId } }],
    });
    return this.getById(manager, libraryId, lockerId, actor);
  }

  async releaseLocker(manager: EntityManager, libraryId: string, lockerId: string, actor: ManagerLockerActorContext): Promise<ManagerLockerItemDomain> {
    const locker = await this.lockLocker(manager, libraryId, lockerId, actor);
    if (locker.status === 'FREE' && !locker.allotted_member_id) throw new ManagerLockersManagementConflictException('Locker is already free');
    if (locker.lost_key_reported === true) {
      throw new ManagerLockersManagementConflictException('Cannot release locker while a lost-key report is unresolved. Resolve or vacate via lost-key workflow first.');
    }

    await manager.query(
      `UPDATE public.admin_lockers
          SET status = 'FREE'::public.admin_lockers_status_enum, allotted_member_id = NULL,
              allotted_by_staff_id = NULL, allotted_by_manager = NULL,
              allotted_date = NULL, expiry_date = NULL, seat_number = NULL,
              lost_key_reported = false, lost_key_fine_minor = 0,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, locker.branch_id, lockerId],
    );
    if (locker.allotted_member_id) {
      await manager.query(
        `UPDATE public.admin_members SET locker_id = NULL, revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND locker_id = $4::uuid AND deleted_at IS NULL`,
        [libraryId, locker.branch_id, locker.allotted_member_id, lockerId],
      );
    }
    await recordLockerAuditAndOutbox(manager, {
      actor, libraryId, resourceId: lockerId, operation: 'LOCKER_RELEASED',
      detail: 'Released locker back to FREE inventory', oldValue: { status: locker.status, memberId: locker.allotted_member_id }, newValue: { status: 'FREE', lostKeyReported: false },
      outboxEvents: [{ eventType: MANAGER_LOCKERS_EVENTS.UPDATED, aggregateId: lockerId, payload: { branchId: locker.branch_id, status: 'FREE', releasedMemberId: locker.allotted_member_id } }],
    });
    return this.getById(manager, libraryId, lockerId, actor);
  }

  async reportLostKey(manager: EntityManager, libraryId: string, lockerId: string, input: ManagerLockerLostKeyInput, actor: ManagerLockerActorContext): Promise<ManagerLockerItemDomain> {
    const locker = await this.lockLocker(manager, libraryId, lockerId, actor);
    await executeReportLostKeyTx(manager, libraryId, lockerId, locker, input, actor);
    return this.getById(manager, libraryId, lockerId, actor);
  }

  private async lockLocker(manager: EntityManager, libraryId: string, lockerId: string, actor: ManagerLockerActorContext): Promise<LockedLockerRow> {
    const rows = (await manager.query(
      `SELECT id, branch_id, status::text AS status, allotted_member_id, lost_key_reported
         FROM public.admin_lockers WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, lockerId],
    )) as LockedLockerRow[];
    const locker = rows[0];
    if (!locker) throw new ManagerLockersManagementNotFoundException('Locker not found');
    if (actor.actorBranchId && locker.branch_id !== actor.actorBranchId) throw new ManagerLockersManagementForbiddenException('Cross-branch access denied');
    return locker;
  }
}
