// RESPONSIBILITY: Transactional SQL writes for member status, profile edit, and graduation archival.
// FLOW: ManagerMembersDirectoryService -> ManagerMembersDirectoryRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_MEMBERS_DIRECTORY_EVENTS,
  type ManagerMemberLiveStatus,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import {
  ManagerMembersDirectoryForbiddenException,
  ManagerMembersDirectoryNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';
import { recordDirectoryAuditAndOutbox } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-audit.helper.js';
import {
  resolveBranchScopedMemberRefs,
  swapMemberSeats,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-profile.helper.js';
import { ManagerMembersDirectoryReadRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerMembersDirectoryDomain } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain.js';
import type { UpdateManagerMemberProfileDto } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory.dto.js';
import type {
  ManagerDirectoryActorContext,
  ManagerDirectoryGraduateInput,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types.js';

@Injectable()
export class ManagerMembersDirectoryRepository {
  constructor(private readonly readRepo: ManagerMembersDirectoryReadRepository) {}

  async updateMemberStatus(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    input: { status: ManagerMemberLiveStatus; expiryDate: string | null; releaseSeat: boolean },
    actor: ManagerDirectoryActorContext,
  ): Promise<ManagerMembersDirectoryDomain> {
    const member = await this.lockMember(manager, libraryId, memberId, actor);
    await manager.query(
      `UPDATE public.admin_members
          SET status = $3::public.admin_members_status_enum, expiry_date = COALESCE($4::date, expiry_date),
              seat_id = CASE WHEN $5::boolean THEN NULL ELSE seat_id END, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, input.status, input.expiryDate, input.releaseSeat, memberId],
    );
    const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [
      { eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.MEMBER_UPDATED, aggregateId: memberId, payload: { branchId: member.branch_id, status: input.status } },
    ];
    if (input.releaseSeat && member.seat_id) {
      await manager.query(
        `UPDATE public.admin_seats SET status = 'FREE'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
        [libraryId, member.branch_id, member.seat_id],
      );
      outboxEvents.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.SEAT_STATUS_UPDATED, aggregateId: member.seat_id, payload: { branchId: member.branch_id, status: 'FREE' } });
    }
    await recordDirectoryAuditAndOutbox(manager, {
      actor, libraryId, resourceId: memberId, operation: 'MEMBER_STATUS_UPDATED',
      detail: `Member status updated to ${input.status}`, oldValue: { status: member.status },
      newValue: { status: input.status, releaseSeat: input.releaseSeat }, outboxEvents,
    });
    return this.readRepo.getMemberById(manager, libraryId, memberId, actor);
  }

  async updateMemberProfile(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    dto: UpdateManagerMemberProfileDto,
    actor: ManagerDirectoryActorContext,
  ): Promise<ManagerMembersDirectoryDomain> {
    const member = await this.lockMember(manager, libraryId, memberId, actor);
    const refs = await resolveBranchScopedMemberRefs(manager, libraryId, member.branch_id, member.seat_id, dto);
    await manager.query(
      `UPDATE public.admin_members
          SET name = COALESCE($3, name), phone = COALESCE($4, phone), email = COALESCE($5, email),
              address = COALESCE($6, address), department = COALESCE($7, department), dob = COALESCE($8::date, dob),
              gender = COALESCE($9, gender), parent_email = COALESCE($10, parent_email), parent_phone = COALESCE($11, parent_phone),
              expiry_date = COALESCE($12::date, expiry_date), category = COALESCE($13, category),
              plan_id = COALESCE($14::uuid, plan_id), shift_id = COALESCE($15::uuid, shift_id),
              seat_id = COALESCE($16::uuid, seat_id), locker_id = COALESCE($17::uuid, locker_id),
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $18::uuid AND deleted_at IS NULL`,
      [
        libraryId, member.branch_id, dto.name ?? null, dto.phone ?? null, dto.email ?? null, dto.address ?? null,
        dto.department ?? null, dto.dob?.slice(0, 10) ?? null, dto.gender ?? null, dto.guardian ?? null,
        dto.emergencyContact ?? null, dto.expiryDate?.slice(0, 10) ?? null, dto.type ?? null,
        refs.planId, refs.shiftId, refs.seatId, refs.lockerId, memberId,
      ],
    );
    const seatEvents = await swapMemberSeats(manager, libraryId, member.branch_id, member.seat_id, refs.seatId);
    await recordDirectoryAuditAndOutbox(manager, {
      actor, libraryId, resourceId: memberId, operation: 'MEMBER_PROFILE_UPDATED',
      detail: 'Member profile updated', oldValue: { seatId: member.seat_id },
      newValue: { planId: refs.planId, shiftId: refs.shiftId, seatId: refs.seatId, lockerId: refs.lockerId },
      outboxEvents: [{ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.MEMBER_UPDATED, aggregateId: memberId, payload: { branchId: member.branch_id } }, ...seatEvents],
    });
    return this.readRepo.getMemberById(manager, libraryId, memberId, actor);
  }

  async graduateMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    input: ManagerDirectoryGraduateInput,
    actor: ManagerDirectoryActorContext,
  ): Promise<ManagerMembersDirectoryDomain> {
    const member = await this.lockMember(manager, libraryId, memberId, actor);
    // Live PG manager_alumni_records uses enums and has no revision column (ADR-001).
    await manager.query(
      `INSERT INTO public.manager_alumni_records (
        id, library_id, branch_id, member_id, left_date, duration_label, exam_name,
        designation, testimonial, current_status, deposit_settlement_status, deposit_amount_minor, currency
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6, $7, $8, $9,
        $10::public.manager_alumni_records_current_status_enum,
        $11::public.manager_alumni_records_deposit_settlement_status_enum, $12::bigint, $13)
      ON CONFLICT (library_id, member_id) DO UPDATE SET
        left_date = EXCLUDED.left_date, duration_label = EXCLUDED.duration_label, exam_name = EXCLUDED.exam_name,
        designation = EXCLUDED.designation, testimonial = EXCLUDED.testimonial, current_status = EXCLUDED.current_status,
        deposit_settlement_status = EXCLUDED.deposit_settlement_status, deposit_amount_minor = EXCLUDED.deposit_amount_minor,
        deleted_at = NULL, updated_at = NOW()`,
      [randomUUID(), libraryId, member.branch_id, member.id, input.leftDate, input.duration, input.exam, input.designation, input.testimonial, input.alumniStatus, input.depositStatus, BigInt(input.depositAmountMinor).toString(), member.currency || 'INR'],
    );
    const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [
      { eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.MEMBER_UPDATED, aggregateId: member.id, payload: { branchId: member.branch_id, status: 'EXPIRED', graduated: true } },
    ];
    if (input.depositStatus === 'REFUNDED' || input.depositStatus === 'SETTLED') {
      const rawDeps: unknown = await manager.query(
        `UPDATE public.admin_security_deposits SET status = 'REFUNDED'::public.admin_security_deposits_status_enum, refunded_date = $3::date,
            deduction_reason = COALESCE(deduction_reason, 'Settled upon member graduation'), revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $4::uuid
            AND status = 'HELD'::public.admin_security_deposits_status_enum AND deleted_at IS NULL
          RETURNING id, COALESCE(deposit_amount_minor, 0)::bigint::text AS dep_text, COALESCE(deduction_amount_minor, 0)::bigint::text AS ded_text, currency`,
        [libraryId, member.branch_id, input.leftDate, member.id],
      );
      const deps = (Array.isArray(rawDeps) && Array.isArray(rawDeps[0]) ? rawDeps[0] : Array.isArray(rawDeps) ? rawDeps : []) as Array<{ id?: string; dep_text?: string; ded_text?: string; currency?: string }>;
      for (const dep of deps) {
        if (!dep?.id) continue;
        const depBig = BigInt(dep.dep_text ?? '0'); const rawDed = BigInt(dep.ded_text ?? '0');
        const dedBig = rawDed > depBig ? depBig : rawDed > 0n ? rawDed : 0n; const netRef = depBig - dedBig; const cur = dep.currency || member.currency || 'INR';
        if (depBig > 0n) {
          const jId = randomUUID();
          await manager.query(`INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency) VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $4::bigint, $5)`, [randomUUID(), libraryId, jId, depBig.toString(), cur, member.branch_id, dep.id, input.leftDate]);
          if (netRef > 0n) await manager.query(`INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency) VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'CASH_RECEIPTS', 'CREDIT', $4::bigint, $5)`, [randomUUID(), libraryId, jId, netRef.toString(), cur, member.branch_id, dep.id, input.leftDate]);
          if (dedBig > 0n) await manager.query(`INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency) VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $4::bigint, $5)`, [randomUUID(), libraryId, jId, dedBig.toString(), cur, member.branch_id, dep.id, input.leftDate]);
        }
        outboxEvents.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.DEPOSIT_SETTLED, aggregateId: dep.id, payload: { memberId: member.id, branchId: member.branch_id, outcome: 'REFUNDED' } });
      }
    }
    if (input.releaseSeat && member.seat_id) {
      await manager.query(`UPDATE public.admin_seats SET status = 'FREE'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`, [libraryId, member.branch_id, member.seat_id]);
      await manager.query(`UPDATE public.manager_seat_allocation_history SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum, occupied_till = $3::date, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $4::uuid AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`, [libraryId, member.branch_id, input.leftDate, member.id]);
      outboxEvents.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.SEAT_STATUS_UPDATED, aggregateId: member.seat_id, payload: { branchId: member.branch_id, status: 'FREE' } });
    }
    if (input.releaseSeat && member.locker_id) {
      await manager.query(`UPDATE public.admin_lockers SET status = 'FREE'::public.admin_lockers_status_enum, allotted_member_id = NULL, allotted_date = NULL, expiry_date = NULL, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`, [libraryId, member.branch_id, member.locker_id]);
      outboxEvents.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.LOCKER_UPDATED, aggregateId: member.locker_id, payload: { branchId: member.branch_id, status: 'FREE' } });
    }
    await manager.query(
      `UPDATE public.admin_members SET status = 'EXPIRED'::public.admin_members_status_enum, seat_id = CASE WHEN $3::boolean THEN NULL ELSE seat_id END,
          locker_id = CASE WHEN $3::boolean THEN NULL ELSE locker_id END, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, input.releaseSeat, member.id],
    );
    await recordDirectoryAuditAndOutbox(manager, {
      actor, libraryId, resourceId: member.id, operation: 'MEMBER_GRADUATED',
      detail: `Member graduated (${input.alumniStatus})`, oldValue: { status: member.status },
      newValue: { status: 'EXPIRED', leftDate: input.leftDate, depositStatus: input.depositStatus }, outboxEvents,
    });
    return this.readRepo.getMemberById(manager, libraryId, member.id, actor);
  }

  private async lockMember(manager: EntityManager, libraryId: string, memberId: string, actor: ManagerDirectoryActorContext) {
    const rows = (await manager.query(
      `SELECT id, branch_id, seat_id, locker_id, currency, status::text AS status
         FROM public.admin_members WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, memberId],
    )) as Array<{ id: string; branch_id: string; seat_id: string | null; locker_id: string | null; currency: string; status: string }>;
    const member = rows[0];
    if (!member) throw new ManagerMembersDirectoryNotFoundException('Member not found');
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) throw new ManagerMembersDirectoryForbiddenException('Cross-branch access denied');
    return member;
  }
}
