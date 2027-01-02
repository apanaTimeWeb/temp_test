// RESPONSIBILITY: Transactional SQL write repository for member alumni archival, subscription close, and soft delete.
// FLOW: ManagerMembersAlumniService -> ManagerMembersAlumniRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { MANAGER_MEMBERS_ALUMNI_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';
import {
  ManagerMembersAlumniConflictException,
  ManagerMembersAlumniForbiddenException,
  ManagerMembersAlumniNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-exceptions/manager-members-alumni.exceptions.js';
import {
  recordAlumniAuditAndOutbox,
  upsertMemberTrustScoreTx,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni-audit.helper.js';
import { ManagerMembersAlumniReadRepository } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni-read.repository.js';
import { settleDepositsOnAlumniArchival } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni-settle.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerMembersAlumniDomain } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-domain/manager-members-alumni.domain.js';
import type {
  ManagerAlumniActorContext,
  ManagerAlumniArchiveInput,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-types/manager-members-alumni.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class ManagerMembersAlumniRepository {
  constructor(private readonly readRepo: ManagerMembersAlumniReadRepository) {}

  /** Archives an active member as alumni, closing subscriptions and settling deposits/seat/locker atomically. */
  async archiveMemberAsAlumni(
    manager: EntityManager,
    libraryId: string,
    input: ManagerAlumniArchiveInput,
    actor: ManagerAlumniActorContext,
  ): Promise<ManagerMembersAlumniDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, seat_id, locker_id, currency, status::text AS status, COALESCE(due_fee_minor, 0)::text AS due_fee_minor
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, input.memberId],
    )) as Array<{ id: string; branch_id: string; seat_id: string | null; locker_id: string | null; currency: string; status: string; due_fee_minor: string }>;
    const member = memberRows[0];
    if (!member) throw new ManagerMembersAlumniNotFoundException('Member not found');
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) {
      throw new ManagerMembersAlumniForbiddenException('Cross-branch access denied');
    }
    if (member.status === 'BLOCKED') {
      throw new ManagerMembersAlumniConflictException('Blocked members cannot be archived directly as alumni');
    }
    // OPS-02: Never refund/settle 100% security deposit while member still owes unpaid fees or fines.
    if (input.depositSettlementStatus === 'REFUNDED' || input.depositSettlementStatus === 'SETTLED') {
      const fineRows = (await manager.query(
        `SELECT COALESCE(SUM(GREATEST(amount_minor - waived_minor - COALESCE(paid_minor, 0), 0)), 0)::bigint::text AS unpaid_fine_minor
           FROM public.manager_fines
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
            AND currency = $4 AND status::text IN ('PENDING', 'PARTIAL', 'OVERDUE') AND deleted_at IS NULL`,
        [libraryId, member.branch_id, member.id, member.currency || 'INR'],
      )) as Array<{ unpaid_fine_minor?: string }>;
      const unpaidFineMinor = BigInt(fineRows[0]?.unpaid_fine_minor ?? '0');
      if (BigInt(member.due_fee_minor || '0') > 0n || unpaidFineMinor > 0n) {
        throw new ManagerMembersAlumniConflictException('Member has pending unpaid fees or fines. Collect dues or settle deposit in Finance before issuing a deposit refund on alumni exit.');
      }
    }

    const dupRows = (await manager.query(
      `SELECT id FROM public.manager_alumni_records
        WHERE library_id = $1::uuid AND member_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, member.id],
    )) as Array<{ id: string }>;
    if (dupRows[0]) {
      throw new ManagerMembersAlumniConflictException('Member is already archived in alumni records');
    }

    const actorUuid = actor.actorId && UUID_RE.test(actor.actorId.trim()) ? actor.actorId.trim().toLowerCase() : null;
    const depSummary = await settleDepositsOnAlumniArchival(manager, {
      libraryId, branchId: member.branch_id, memberId: member.id, leftDate: input.leftDate,
      currency: member.currency || 'INR', actorId: actorUuid, depositStatus: input.depositSettlementStatus,
    });

    const alumniId = randomUUID();
    await manager.query(
      `INSERT INTO public.manager_alumni_records (
        id, library_id, branch_id, member_id, left_date, duration_label, exam_name,
        designation, testimonial, current_status, deposit_settlement_status, deposit_amount_minor, currency
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6, $7, $8, $9,
        $10::public.manager_alumni_records_current_status_enum,
        $11::public.manager_alumni_records_deposit_settlement_status_enum, $12::bigint, $13)`,
      [
        alumniId, libraryId, member.branch_id, member.id, input.leftDate,
        input.duration, input.exam, input.designation, input.testimonial,
        input.currentStatus, input.depositSettlementStatus, depSummary.totalDepositMinor.toString(),
        member.currency || 'INR',
      ],
    );

    const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [
      { eventType: MANAGER_MEMBERS_ALUMNI_EVENTS.MEMBER_UPDATED, aggregateId: member.id, payload: { branchId: member.branch_id, status: 'EXPIRED', alumniId } },
      ...depSummary.outboxEvents,
    ];

    if (member.seat_id) {
      // OPS-02: Guard shared seats so freeing one alumnus does not vacate another active occupant's desk.
      await manager.query(
        `UPDATE public.admin_seats s SET status = 'FREE'::public.admin_seats_status_enum, revision = s.revision + 1, updated_at = NOW()
          WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.id = $3::uuid AND s.deleted_at IS NULL
            AND NOT EXISTS (
              SELECT 1 FROM public.admin_members om
               WHERE om.library_id = $1::uuid AND om.branch_id = $2::uuid AND om.seat_id = s.id
                 AND om.id <> $4::uuid AND om.status::text = 'ACTIVE' AND om.deleted_at IS NULL
            )`,
        [libraryId, member.branch_id, member.seat_id, member.id],
      );
      await manager.query(
        `UPDATE public.manager_seat_allocation_history
            SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
                occupied_till = CASE WHEN $3::date >= occupied_from THEN $3::date ELSE NULL END,
                duration_days = CASE WHEN $3::date >= occupied_from THEN GREATEST(0, ($3::date - occupied_from)) ELSE 0 END,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $4::uuid
            AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`,
        [libraryId, member.branch_id, input.leftDate, member.id],
      );
    }

    if (member.locker_id) {
      await manager.query(
        `UPDATE public.admin_lockers
            SET status = 'FREE'::public.admin_lockers_status_enum, allotted_member_id = NULL, allotted_date = NULL,
                expiry_date = NULL, revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid
            AND allotted_member_id = $4::uuid AND deleted_at IS NULL`,
        [libraryId, member.branch_id, member.locker_id, member.id],
      );
      outboxEvents.push({ eventType: MANAGER_MEMBERS_ALUMNI_EVENTS.LOCKER_UPDATED, aggregateId: member.locker_id, payload: { branchId: member.branch_id, status: 'FREE', releasedMemberId: member.id } });
    }

    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET status = 'EXPIRED', revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status = 'ACTIVE' AND deleted_at IS NULL`,
      [libraryId, member.branch_id, member.id],
    );

    // manager_payment_promises_status_enum permits PENDING | OVERDUE | FULFILLED | BROKEN (no CANCELLED state).
    await manager.query(
      `UPDATE public.manager_payment_promises
          SET status = 'BROKEN'::public.manager_payment_promises_status_enum,
              notes = CASE
                WHEN notes IS NULL OR BTRIM(notes) = '' THEN 'Closed automatically on alumni archival'
                WHEN POSITION('alumni archival' IN LOWER(notes)) > 0 THEN notes
                ELSE LEFT(notes || ' | Closed on alumni archival', 255)
              END,
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status IN ('PENDING'::public.manager_payment_promises_status_enum, 'OVERDUE'::public.manager_payment_promises_status_enum)
          AND deleted_at IS NULL`,
      [libraryId, member.branch_id, member.id],
    );
    await upsertMemberTrustScoreTx(manager, libraryId, member.branch_id, member.id);

    await manager.query(
      `UPDATE public.admin_members
          SET status = 'EXPIRED'::public.admin_members_status_enum, seat_id = NULL, locker_id = NULL, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, member.id],
    );

    await recordAlumniAuditAndOutbox(manager, {
      actor, libraryId, resourceId: alumniId, operation: 'MEMBER_ALUMNI_ARCHIVED',
      detail: `Member ${member.id} archived as alumni`,
      oldValue: { memberStatus: member.status, seatId: member.seat_id, lockerId: member.locker_id },
      newValue: { alumniId, leftDate: input.leftDate, currentStatus: input.currentStatus, depositSettlementStatus: input.depositSettlementStatus, depositAmountMinor: depSummary.totalDepositMinor.toString() },
      outboxEvents,
    });
    return this.readRepo.getById(manager, libraryId, alumniId, actor);
  }

  /** Soft-deletes an alumni record within tenant and branch scope with audit logging. */
  async deleteAlumniRecord(
    manager: EntityManager, libraryId: string, id: string, actor: ManagerAlumniActorContext,
  ): Promise<{ id: string }> {
    const existing = (await manager.query(
      `SELECT id, branch_id, member_id FROM public.manager_alumni_records
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, id],
    )) as Array<{ id: string; branch_id: string; member_id: string }>;
    const row = existing[0];
    if (!row) throw new ManagerMembersAlumniNotFoundException('Alumni record not found');
    if (actor.actorBranchId && row.branch_id !== actor.actorBranchId) {
      throw new ManagerMembersAlumniForbiddenException('Cross-branch access denied');
    }
    await manager.query(
      `UPDATE public.manager_alumni_records SET deleted_at = NOW(), updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, row.branch_id, id],
    );
    await recordAlumniAuditAndOutbox(manager, {
      actor, libraryId, resourceId: id, operation: 'MEMBER_ALUMNI_DELETED',
      detail: `Soft-deleted alumni record ${id}`, oldValue: { memberId: row.member_id }, newValue: { deleted: true }, outboxEvents: [],
    });
    return { id: row.id };
  }
}
