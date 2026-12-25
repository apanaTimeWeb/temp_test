// RESPONSIBILITY: Transactional SQL write repository for locker create, allot, release, and lost-key reporting.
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
import { parseSafeLockerMinor } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-mappers/manager-lockers-management.mapper.js';
import {
  recordLockerAuditAndOutbox,
  toLockerUuidOrNull,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management-audit.helper.js';
import { ManagerLockersManagementRepositoryBase } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management-base.repository.js';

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
    let branchId = input.branchId ?? null;
    if (!branchId) {
      const rows = (await manager.query(`SELECT id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`, [libraryId])) as Array<{ id: string }>;
      branchId = rows[0]?.id ?? null;
    }
    if (!branchId) throw new ManagerLockersManagementNotFoundException('No active branch found for locker creation');
    if (actor.actorBranchId && branchId !== actor.actorBranchId) throw new ManagerLockersManagementForbiddenException('Cross-branch access denied');

    const existing = (await manager.query(
      `SELECT id FROM public.admin_lockers WHERE library_id = $1::uuid AND branch_id = $2::uuid AND UPPER(locker_code) = $3 AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId, input.lockerCode],
    )) as Array<{ id: string }>;
    if (existing[0]) throw new ManagerLockersManagementConflictException(`Locker ${input.lockerCode} already exists`);

    const lockerId = randomUUID();
    await manager.query(
      `INSERT INTO public.admin_lockers (id, library_id, branch_id, locker_code, status, key_number)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::public.admin_lockers_status_enum, $6)`,
      [lockerId, libraryId, branchId, input.lockerCode, input.status, input.keyNumber ?? `KEY-${input.lockerCode}`],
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

    await manager.query(
      `UPDATE public.admin_lockers
          SET status = 'OCCUPIED'::public.admin_lockers_status_enum, allotted_member_id = $3::uuid,
              allotted_by_staff_id = $4::uuid, allotted_by_manager = $5, allotted_date = $6::date, expiry_date = $7::date,
              key_number = COALESCE($8, key_number), lost_key_reported = false, lost_key_fine_minor = 0,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $9::uuid AND deleted_at IS NULL`,
      [libraryId, locker.branch_id, input.memberId, actorUuid, actorDisplayName, input.businessDate, input.expiryDate, input.keyNumber ?? null, lockerId],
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

    await manager.query(
      `UPDATE public.admin_lockers
          SET status = 'FREE'::public.admin_lockers_status_enum, allotted_member_id = NULL, allotted_date = NULL, expiry_date = NULL,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, locker.branch_id, lockerId],
    );
    if (locker.allotted_member_id) {
      await manager.query(
        `UPDATE public.admin_members SET locker_id = NULL, revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
        [libraryId, locker.branch_id, locker.allotted_member_id],
      );
    }
    await recordLockerAuditAndOutbox(manager, {
      actor, libraryId, resourceId: lockerId, operation: 'LOCKER_RELEASED',
      detail: 'Released locker back to FREE inventory', oldValue: { status: locker.status, memberId: locker.allotted_member_id }, newValue: { status: 'FREE' },
      outboxEvents: [{ eventType: MANAGER_LOCKERS_EVENTS.UPDATED, aggregateId: lockerId, payload: { branchId: locker.branch_id, status: 'FREE', releasedMemberId: locker.allotted_member_id } }],
    });
    return this.getById(manager, libraryId, lockerId, actor);
  }

  async reportLostKey(manager: EntityManager, libraryId: string, lockerId: string, input: ManagerLockerLostKeyInput, actor: ManagerLockerActorContext): Promise<ManagerLockerItemDomain> {
    const locker = await this.lockLocker(manager, libraryId, lockerId, actor);
    const fineBig = BigInt(input.fineMinor);
    const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [
      { eventType: MANAGER_LOCKERS_EVENTS.UPDATED, aggregateId: lockerId, payload: { branchId: locker.branch_id, lostKeyReported: true, vacateNow: input.vacateNow, fineMinor: input.fineMinor } },
    ];
    await manager.query(
      input.vacateNow
        ? `UPDATE public.admin_lockers SET lost_key_reported = true, lost_key_fine_minor = $3::bigint, status = 'MAINTENANCE'::public.admin_lockers_status_enum, allotted_member_id = NULL, allotted_date = NULL, expiry_date = NULL, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`
        : `UPDATE public.admin_lockers SET lost_key_reported = true, lost_key_fine_minor = $3::bigint, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, locker.branch_id, fineBig.toString(), lockerId],
    );
    if (locker.allotted_member_id && input.vacateNow) {
      await manager.query(`UPDATE public.admin_members SET locker_id = NULL, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`, [libraryId, locker.branch_id, locker.allotted_member_id]);
    }
    let depositCurrency = 'INR';
    if (locker.allotted_member_id && input.deductFromDeposit && fineBig > 0n) {
      const deps = (await manager.query(
        `SELECT id, currency, deposit_amount_minor::bigint::text AS dep_text, deduction_amount_minor::bigint::text AS ded_text
           FROM public.admin_security_deposits
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid AND status = 'HELD'::public.admin_security_deposits_status_enum AND deleted_at IS NULL
          LIMIT 1 FOR UPDATE`,
        [libraryId, locker.branch_id, locker.allotted_member_id],
      )) as Array<{ id: string; currency?: string | null; dep_text: string; ded_text: string }>;
      if (!deps[0]) throw new ManagerLockersManagementConflictException('No HELD security deposit found for member');
      depositCurrency = deps[0].currency || 'INR';
      const depBig = parseSafeLockerMinor(deps[0].dep_text, 'deposit_amount_minor');
      const nextDed = parseSafeLockerMinor(deps[0].ded_text, 'deduction_amount_minor') + fineBig;
      if (nextDed > depBig) throw new ManagerLockersManagementValidationException('Lost-key fine exceeds held security deposit');
      const nextDepStatus = nextDed === depBig ? 'FORFEITED' : 'HELD';
      await manager.query(
        `UPDATE public.admin_security_deposits SET deduction_amount_minor = $3::bigint, deduction_reason = $4, status = $5::public.admin_security_deposits_status_enum, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
        [libraryId, locker.branch_id, nextDed.toString(), (input.notes ?? 'Lost locker key fine').slice(0, 255), nextDepStatus, deps[0].id],
      );
      if (nextDepStatus === 'FORFEITED') {
        await manager.query(`INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency) VALUES ($1::uuid, $2::uuid, $7::uuid, 'SECURITY_DEPOSIT', $8::uuid, $9::date, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $4::bigint, $5), ($6::uuid, $2::uuid, $7::uuid, 'SECURITY_DEPOSIT', $8::uuid, $9::date, $3::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $4::bigint, $5)`, [randomUUID(), libraryId, randomUUID(), depBig.toString(), depositCurrency, randomUUID(), locker.branch_id, deps[0].id, input.businessDate]);
        outboxEvents.push({ eventType: MANAGER_LOCKERS_EVENTS.DEPOSIT_SETTLED, aggregateId: deps[0].id, payload: { memberId: locker.allotted_member_id, branchId: locker.branch_id, outcome: 'FORFEITED' } });
      }
    }
    if (locker.allotted_member_id && fineBig > 0n) {
      const fineStatus = input.deductFromDeposit ? 'PAID' : 'PENDING';
      await manager.query(
        `INSERT INTO public.manager_fines (id, library_id, branch_id, member_id, fine_type, amount_minor, waived_minor, currency, days_overdue, due_date, status) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'LOST_KEY'::public.manager_fines_fine_type_enum, $5::bigint, 0, $8, 0, $6::date, $7::public.manager_fines_status_enum)`,
        [randomUUID(), libraryId, locker.branch_id, locker.allotted_member_id, fineBig.toString(), input.businessDate, fineStatus, depositCurrency],
      );
    }
    await recordLockerAuditAndOutbox(manager, {
      actor, libraryId, resourceId: lockerId, operation: 'LOCKER_LOST_KEY_REPORTED',
      detail: `Lost key reported (fine=${input.fineMinor}, vacate=${input.vacateNow})`,
      oldValue: { status: locker.status }, newValue: { lostKeyReported: true, fineMinor: input.fineMinor, deductFromDeposit: input.deductFromDeposit, vacateNow: input.vacateNow }, outboxEvents,
    });
    return this.getById(manager, libraryId, lockerId, actor);
  }

  private async lockLocker(manager: EntityManager, libraryId: string, lockerId: string, actor: ManagerLockerActorContext) {
    const rows = (await manager.query(
      `SELECT id, branch_id, status::text AS status, allotted_member_id FROM public.admin_lockers WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, lockerId],
    )) as Array<{ id: string; branch_id: string; status: string; allotted_member_id: string | null }>;
    const locker = rows[0];
    if (!locker) throw new ManagerLockersManagementNotFoundException('Locker not found');
    if (actor.actorBranchId && locker.branch_id !== actor.actorBranchId) throw new ManagerLockersManagementForbiddenException('Cross-branch access denied');
    return locker;
  }
}
