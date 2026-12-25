// RESPONSIBILITY: Transactional SQL write repository for member alumni archival and soft deletion.
// FLOW: ManagerMembersAlumniService -> ManagerMembersAlumniRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { MANAGER_MEMBERS_ALUMNI_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';
import {
  ManagerMembersAlumniConflictException,
  ManagerMembersAlumniForbiddenException,
  ManagerMembersAlumniNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-exceptions/manager-members-alumni.exceptions.js';
import { recordAlumniAuditAndOutbox } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni-audit.helper.js';
import { ManagerMembersAlumniReadRepository } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerMembersAlumniDomain } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-domain/manager-members-alumni.domain.js';
import type {
  ManagerAlumniActorContext,
  ManagerAlumniArchiveInput,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-types/manager-members-alumni.types.js';

@Injectable()
export class ManagerMembersAlumniRepository {
  constructor(private readonly readRepo: ManagerMembersAlumniReadRepository) {}

  /** Archives a member as alumni, releasing seat/locker/deposit atomically with enum casts & audit/outbox. */
  async archiveMemberAsAlumni(
    manager: EntityManager,
    libraryId: string,
    input: ManagerAlumniArchiveInput,
    actor: ManagerAlumniActorContext,
  ): Promise<ManagerMembersAlumniDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, seat_id, locker_id, currency, status::text AS status
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, input.memberId],
    )) as Array<{ id: string; branch_id: string; seat_id: string | null; locker_id: string | null; currency: string; status: string }>;
    const member = memberRows[0];
    if (!member) throw new ManagerMembersAlumniNotFoundException('Member not found');
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) {
      throw new ManagerMembersAlumniForbiddenException('Cross-branch access denied');
    }

    const dupRows = (await manager.query(
      `SELECT id FROM public.manager_alumni_records WHERE library_id = $1::uuid AND member_id = $2::uuid LIMIT 1`,
      [libraryId, member.id],
    )) as Array<{ id: string }>;
    if (dupRows[0]) {
      throw new ManagerMembersAlumniConflictException('Member is already archived in alumni records');
    }

    // Live PG manager_alumni_records uses enums and has no revision column (ADR-001).
    const alumniId = randomUUID();
    await manager.query(
      `INSERT INTO public.manager_alumni_records (
        id, library_id, branch_id, member_id, left_date, duration_label, exam_name,
        designation, testimonial, current_status, deposit_settlement_status, deposit_amount_minor, currency
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6, $7, $8, $9,
        $10::public.manager_alumni_records_current_status_enum,
        $11::public.manager_alumni_records_deposit_settlement_status_enum,
        $12::bigint, $13
      )`,
      [
        alumniId, libraryId, member.branch_id, member.id, input.leftDate,
        input.duration, input.exam, input.designation, input.testimonial,
        input.currentStatus, input.depositSettlementStatus, BigInt(input.depositAmountMinor).toString(),
        member.currency || 'INR',
      ],
    );

    const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [
      { eventType: MANAGER_MEMBERS_ALUMNI_EVENTS.MEMBER_UPDATED, aggregateId: member.id, payload: { branchId: member.branch_id, status: 'EXPIRED', alumniId } },
    ];

    if (input.depositSettlementStatus === 'REFUNDED' || input.depositSettlementStatus === 'SETTLED') {
      const rawSettled: unknown = await manager.query(
        `UPDATE public.admin_security_deposits
            SET status = 'REFUNDED'::public.admin_security_deposits_status_enum, refunded_date = $3::date,
                deduction_reason = COALESCE(deduction_reason, 'Settled upon alumni archival'), revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $4::uuid
            AND status = 'HELD'::public.admin_security_deposits_status_enum AND deleted_at IS NULL
          RETURNING id, COALESCE(deposit_amount_minor, 0)::bigint::text AS dep_text, COALESCE(deduction_amount_minor, 0)::bigint::text AS ded_text, currency`,
        [libraryId, member.branch_id, input.leftDate, member.id],
      );
      // TypeORM PostgresQueryRunner returns [rows, affectedCount] for UPDATE ... RETURNING.
      const settledDeps = (Array.isArray(rawSettled) && Array.isArray(rawSettled[0]) ? rawSettled[0] : Array.isArray(rawSettled) ? rawSettled : []) as Array<{ id?: string; dep_text?: string; ded_text?: string; currency?: string }>;
      for (const dep of settledDeps) {
        if (dep?.id) {
          const depBig = BigInt(dep.dep_text ?? '0'); const rawDed = BigInt(dep.ded_text ?? '0');
          const dedBig = rawDed > depBig ? depBig : rawDed > 0n ? rawDed : 0n; const netRef = depBig - dedBig; const cur = dep.currency || member.currency || 'INR';
          if (depBig > 0n) {
            const jId = randomUUID();
            await manager.query(`INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency) VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $4::bigint, $5)`, [randomUUID(), libraryId, jId, depBig.toString(), cur, member.branch_id, dep.id, input.leftDate]);
            if (netRef > 0n) await manager.query(`INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency) VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'CASH_RECEIPTS', 'CREDIT', $4::bigint, $5)`, [randomUUID(), libraryId, jId, netRef.toString(), cur, member.branch_id, dep.id, input.leftDate]);
            if (dedBig > 0n) await manager.query(`INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency) VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $4::bigint, $5)`, [randomUUID(), libraryId, jId, dedBig.toString(), cur, member.branch_id, dep.id, input.leftDate]);
          }
          outboxEvents.push({ eventType: MANAGER_MEMBERS_ALUMNI_EVENTS.DEPOSIT_SETTLED, aggregateId: dep.id, payload: { memberId: member.id, branchId: member.branch_id, outcome: 'REFUNDED' } });
        }
      }
    }

    if (member.seat_id) {
      await manager.query(
        `UPDATE public.admin_seats SET status = 'FREE'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
        [libraryId, member.branch_id, member.seat_id],
      );
      await manager.query(
        `UPDATE public.manager_seat_allocation_history
            SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum, occupied_till = $3::date, updated_at = NOW()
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
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
        [libraryId, member.branch_id, member.locker_id],
      );
      outboxEvents.push({ eventType: MANAGER_MEMBERS_ALUMNI_EVENTS.LOCKER_UPDATED, aggregateId: member.locker_id, payload: { branchId: member.branch_id, status: 'FREE', releasedMemberId: member.id } });
    }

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
      newValue: { alumniId, leftDate: input.leftDate, currentStatus: input.currentStatus, depositSettlementStatus: input.depositSettlementStatus },
      outboxEvents,
    });
    return this.readRepo.getById(manager, libraryId, alumniId, actor);
  }

  /** Soft-deletes an alumni record within tenant and branch scope with audit logging. */
  async deleteAlumniRecord(
    manager: EntityManager,
    libraryId: string,
    id: string,
    actor: ManagerAlumniActorContext,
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
