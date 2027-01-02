// RESPONSIBILITY: Transactional SQL writes for member status, profile edit (with seat/locker/history sync), and canonical graduation refunds.
// FLOW: ManagerMembersDirectoryService -> ManagerMembersDirectoryRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_MEMBERS_DIRECTORY_EVENTS,
  type ManagerMemberLiveStatus,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import {
  ManagerMembersDirectoryConflictException,
  ManagerMembersDirectoryForbiddenException,
  ManagerMembersDirectoryNotFoundException,
  ManagerMembersDirectoryValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';
import {
  recordDirectoryAuditAndOutbox,
  upsertMemberTrustScoreTx,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-audit.helper.js';
import { settleHeldDepositsOnGraduation } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-graduate.helper.js';
import {
  assertProfilePhoneAllowed,
  resolveBranchScopedMemberRefs,
  swapMemberLockers,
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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class ManagerMembersDirectoryRepository {
  constructor(private readonly readRepo: ManagerMembersDirectoryReadRepository) {}

  async updateMemberStatus(
    manager: EntityManager, libraryId: string, memberId: string,
    input: { status: ManagerMemberLiveStatus; expiryDate: string | null; releaseSeat: boolean },
    actor: ManagerDirectoryActorContext,
  ): Promise<ManagerMembersDirectoryDomain> {
    const member = await this.lockMember(manager, libraryId, memberId, actor);
    if (input.expiryDate && member.join_date && input.expiryDate.slice(0, 10) < member.join_date.slice(0, 10)) {
      throw new ManagerMembersDirectoryValidationException('Expiry date cannot be earlier than join date.');
    }
    const businessDate = await this.readRepo.resolveTenantBusinessDate(manager, libraryId);
    await manager.query(
      `UPDATE public.admin_members
          SET status = $3::public.admin_members_status_enum, expiry_date = COALESCE($4::date, expiry_date),
              seat_id = CASE WHEN $5::boolean THEN NULL ELSE seat_id END,
              locker_id = CASE WHEN $5::boolean THEN NULL ELSE locker_id END,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, input.status, input.expiryDate, input.releaseSeat, memberId],
    );
    const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [
      { eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.MEMBER_UPDATED, aggregateId: memberId, payload: { branchId: member.branch_id, status: input.status } },
    ];
    if (input.releaseSeat && member.seat_id) {
      outboxEvents.push(...(await swapMemberSeats(manager, libraryId, member.branch_id, member.seat_id, null, { memberId, shiftId: member.shift_id, lockerId: null, businessDate, clearSeat: true })));
    }
    if (input.releaseSeat && member.locker_id) {
      outboxEvents.push(...(await swapMemberLockers(manager, libraryId, member.branch_id, memberId, member.locker_id, null, true, businessDate, null)));
    }
    await recordDirectoryAuditAndOutbox(manager, {
      actor, libraryId, resourceId: memberId, operation: 'MEMBER_STATUS_UPDATED',
      detail: `Member status updated from ${member.status} to ${input.status}${input.expiryDate ? ` (expiry: ${input.expiryDate})` : ''}`,
      oldValue: { status: member.status, expiryDate: member.expiry_date, dueFeeMinor: member.due_fee_minor },
      newValue: { branchId: member.branch_id, status: input.status, expiryDate: input.expiryDate ?? member.expiry_date, releaseSeat: input.releaseSeat }, outboxEvents,
    });
    return this.readRepo.getMemberById(manager, libraryId, memberId, actor);
  }

  async updateMemberProfile(
    manager: EntityManager, libraryId: string, memberId: string,
    dto: UpdateManagerMemberProfileDto, actor: ManagerDirectoryActorContext,
  ): Promise<ManagerMembersDirectoryDomain> {
    const member = await this.lockMember(manager, libraryId, memberId, actor);
    const nextExp = dto.expiryDate?.slice(0, 10);
    if (nextExp && member.join_date && nextExp < member.join_date.slice(0, 10)) {
      throw new ManagerMembersDirectoryValidationException('Expiry date cannot be earlier than join date.');
    }
    if (dto.phone) await assertProfilePhoneAllowed(manager, libraryId, member.branch_id, memberId, dto.phone);
    const businessDate = await this.readRepo.resolveTenantBusinessDate(manager, libraryId);
    const refs = await resolveBranchScopedMemberRefs(manager, libraryId, member.branch_id, memberId, member.seat_id, member.locker_id, dto);
    // OPS-07: Prevent silent free plan upgrades on profile edit; require acknowledgeFeeDelta and record positive due delta atomically.
    let feeDeltaMinor = 0n;
    if (refs.planId && refs.planId !== member.plan_id) {
      const planPrices = (await manager.query(
        `SELECT id::text AS id, COALESCE(price_minor, 0)::bigint::text AS price_minor
           FROM public.admin_membership_plans
          WHERE library_id = $1::uuid
            AND id IN ($2::uuid, COALESCE($3::uuid, $2::uuid))`,
        [libraryId, refs.planId, member.plan_id],
      )) as Array<{ id: string; price_minor: string }>;
      const newPrice = BigInt(planPrices.find((p) => p.id === refs.planId)?.price_minor ?? '0');
      const oldPrice = member.plan_id ? BigInt(planPrices.find((p) => p.id === member.plan_id)?.price_minor ?? '0') : 0n;
      if (newPrice > oldPrice) {
        feeDeltaMinor += newPrice - oldPrice;
        if (!dto.acknowledgeFeeDelta) {
          throw new ManagerMembersDirectoryConflictException(
            'Upgrading to a higher-priced plan requires fee delta acknowledgement (acknowledgeFeeDelta: true) or using Renewals.',
          );
        }
      }
    }
    if (refs.shiftId && refs.shiftId !== member.shift_id) {
      const shiftPrices = (await manager.query(
        `SELECT id::text AS id, COALESCE(monthly_price_minor, 0)::bigint::text AS price_minor
           FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid
             AND id = ANY($3::uuid[])`,
        [libraryId, member.branch_id, member.shift_id ? [refs.shiftId, member.shift_id] : [refs.shiftId]],
      )) as Array<{ id: string; price_minor: string }>;
      const newShiftPrice = BigInt(shiftPrices.find((s) => s.id === refs.shiftId)?.price_minor ?? '0');
      const oldShiftPrice = member.shift_id ? BigInt(shiftPrices.find((s) => s.id === member.shift_id)?.price_minor ?? '0') : 0n;
      if (newShiftPrice > oldShiftPrice) {
        feeDeltaMinor += newShiftPrice - oldShiftPrice;
        if (!dto.acknowledgeFeeDelta) {
          throw new ManagerMembersDirectoryConflictException(
            'Upgrading to a higher-priced shift requires fee delta acknowledgement (acknowledgeFeeDelta: true) or using Renewals.',
          );
        }
      }
    }
    if (refs.hasShiftUpdate && refs.additionalShiftIds.length > 0) {
      const existingExtraRows = (await manager.query(
        `SELECT additional_shift_ids FROM public.admin_members WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, memberId],
      )) as Array<{ additional_shift_ids?: string[] | null }>;
      const alreadyHeld = new Set([member.shift_id, ...(existingExtraRows[0]?.additional_shift_ids ?? [])].filter(Boolean).map((x) => String(x).toLowerCase()));
      const addedExtras = refs.additionalShiftIds.filter((id) => !alreadyHeld.has(id.toLowerCase()));
      if (addedExtras.length > 0) {
        const extraPrices = (await manager.query(
          `SELECT id::text AS id, COALESCE(monthly_price_minor, 0)::bigint::text AS price_minor
             FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND id = ANY($3::uuid[])`,
          [libraryId, member.branch_id, addedExtras],
        )) as Array<{ id: string; price_minor: string }>;
        const addedSum = extraPrices.reduce((sum, r) => sum + BigInt(r.price_minor || '0'), 0n);
        if (addedSum > 0n) {
          feeDeltaMinor += addedSum;
          if (!dto.acknowledgeFeeDelta) {
            throw new ManagerMembersDirectoryConflictException(
              'Adding extra paid shifts requires fee delta acknowledgement (acknowledgeFeeDelta: true) or using Renewals.',
            );
          }
        }
      }
    }
    const nextStatus = dto.status ? (dto.status === 'ON_LEAVE' ? 'SUSPENDED' : dto.status) : null;
    const deptValue = dto.department ?? null;
    const resolvedParentEmail = dto.parentEmail
      ?? (dto.guardian && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dto.guardian) ? dto.guardian : null);
    const resolvedGuardianName = dto.guardian && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dto.guardian) ? dto.guardian.trim().slice(0, 120) : null;
    await manager.query(
      `UPDATE public.admin_members
          SET name = COALESCE($3, name), phone = COALESCE($4, phone), email = COALESCE($5, email),
              address = COALESCE($6, address), department = COALESCE($7, department),
              college = COALESCE($23, college), preparation_for = COALESCE($24, preparation_for),
              remarks = COALESCE($25, remarks), floor = COALESCE($26, floor),
              dob = COALESCE($8::date, dob),
              gender = COALESCE($9, gender), parent_email = COALESCE($10, parent_email), parent_phone = COALESCE($11, parent_phone),
              guardian_name = COALESCE($22, guardian_name),
              expiry_date = COALESCE($12::date, expiry_date), category = COALESCE($13, category),
              status = COALESCE($19::public.admin_members_status_enum, status),
              plan_id = COALESCE($14::uuid, plan_id), shift_id = COALESCE($15::uuid, shift_id),
              additional_shift_ids = CASE WHEN $28::boolean THEN $29::uuid[] ELSE additional_shift_ids END,
              seat_id = CASE WHEN $20::boolean THEN NULL ELSE COALESCE($16::uuid, seat_id) END,
              locker_id = CASE WHEN $21::boolean THEN NULL ELSE COALESCE($17::uuid, locker_id) END,
              due_fee_minor = COALESCE(due_fee_minor, 0) + $27::bigint,
              fee_status = CASE WHEN (COALESCE(due_fee_minor, 0) + $27::bigint) > 0 THEN 'DUE'::public.admin_members_fee_status_enum ELSE fee_status END,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $18::uuid AND deleted_at IS NULL`,
      [
        libraryId, member.branch_id, dto.name ?? null, dto.phone ?? null, dto.email ?? null, dto.address ?? null,
        deptValue, dto.dob?.slice(0, 10) ?? null, dto.gender ?? null, resolvedParentEmail,
        dto.emergencyContact ?? null, dto.expiryDate?.slice(0, 10) ?? null, dto.type ?? null,
        refs.planId, refs.shiftId, refs.seatId, refs.lockerId, memberId, nextStatus, refs.clearSeat, refs.clearLocker,
        resolvedGuardianName, dto.college ?? null, dto.preparationFor ?? null, dto.remarks ?? null, dto.floor ?? null,
        feeDeltaMinor.toString(),
        refs.hasShiftUpdate,
        refs.additionalShiftIds,
      ],
    );
    const actorUuid = actor.actorId && UUID_RE.test(actor.actorId.trim()) ? actor.actorId.trim().toLowerCase() : null;
    if (feeDeltaMinor > 0n) {
      const journalId = randomUUID();
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $3::uuid, 'FEE_ADJUSTMENT', $4::uuid, $5::date, $6::uuid, 'ACCOUNTS_RECEIVABLE', 'DEBIT', $7::bigint, $8),
                ($9::uuid, $2::uuid, $3::uuid, 'FEE_ADJUSTMENT', $4::uuid, $5::date, $6::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $7::bigint, $8)`,
        [randomUUID(), libraryId, member.branch_id, memberId, businessDate, journalId, feeDeltaMinor.toString(), member.currency || 'INR', randomUUID()],
      );
      await manager.query(
        `UPDATE public.manager_member_subscriptions
            SET total_amount_minor = total_amount_minor + $3::bigint,
                due_amount_minor = due_amount_minor + $3::bigint,
                updated_at = NOW()
          WHERE id = (
            SELECT id FROM public.manager_member_subscriptions
             WHERE library_id = $1::uuid AND branch_id = $4::uuid AND member_id = $2::uuid
               AND status::text = 'ACTIVE' AND deleted_at IS NULL
             ORDER BY end_date DESC, created_at DESC LIMIT 1
          )`,
        [libraryId, memberId, feeDeltaMinor.toString(), member.branch_id],
      );
    }
    const seatEvents = await swapMemberSeats(manager, libraryId, member.branch_id, member.seat_id, refs.seatId, {
      memberId, shiftId: refs.shiftId ?? member.shift_id, lockerId: refs.clearLocker ? null : (refs.lockerId ?? member.locker_id),
      businessDate, clearSeat: refs.clearSeat,
    });
    const lockerEvents = await swapMemberLockers(manager, libraryId, member.branch_id, memberId, member.locker_id, refs.lockerId, refs.clearLocker, businessDate, actorUuid);
    const diffNotes: string[] = [];
    if (nextExp && nextExp !== member.expiry_date?.slice(0, 10)) diffNotes.push(`expiry ${member.expiry_date?.slice(0, 10) ?? '—'} → ${nextExp}`);
    if (feeDeltaMinor > 0n) diffNotes.push(`fee delta +${feeDeltaMinor.toString()} minor`);
    if (refs.planId && refs.planId !== member.plan_id) diffNotes.push('plan changed');
    if (nextStatus && nextStatus !== member.status) diffNotes.push(`status ${member.status} → ${nextStatus}`);
    await recordDirectoryAuditAndOutbox(manager, {
      actor, libraryId, resourceId: memberId, operation: 'MEMBER_PROFILE_UPDATED',
      detail: diffNotes.length > 0 ? `Member updated: ${diffNotes.join(', ')}` : 'Member profile updated',
      oldValue: {
        status: member.status, planId: member.plan_id, shiftId: member.shift_id,
        seatId: member.seat_id, lockerId: member.locker_id,
        expiryDate: member.expiry_date?.slice(0, 10) ?? null, dueFeeMinor: member.due_fee_minor,
      },
      newValue: {
        branchId: member.branch_id, status: nextStatus ?? member.status,
        planId: refs.planId ?? member.plan_id, shiftId: refs.shiftId ?? member.shift_id,
        additionalShiftIds: refs.hasShiftUpdate ? refs.additionalShiftIds : undefined,
        seatId: refs.clearSeat ? null : (refs.seatId ?? member.seat_id),
        lockerId: refs.clearLocker ? null : (refs.lockerId ?? member.locker_id),
        expiryDate: nextExp ?? member.expiry_date?.slice(0, 10) ?? null,
        feeDeltaMinor: feeDeltaMinor.toString(),
        remarks: dto.remarks ?? null,
      },
      outboxEvents: [{ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.MEMBER_UPDATED, aggregateId: memberId, payload: { branchId: member.branch_id } }, ...seatEvents, ...lockerEvents],
    });
    return this.readRepo.getMemberById(manager, libraryId, memberId, actor);
  }

  async graduateMember(
    manager: EntityManager, libraryId: string, memberId: string,
    input: ManagerDirectoryGraduateInput, actor: ManagerDirectoryActorContext,
  ): Promise<ManagerMembersDirectoryDomain> {
    const member = await this.lockMember(manager, libraryId, memberId, actor);
    if (member.status === 'BLOCKED' || member.status === 'SUSPENDED') {
      throw new ManagerMembersDirectoryConflictException(`${member.status} members cannot be graduated directly.`);
    }
    const dupAlumni = (await manager.query(
      `SELECT id FROM public.manager_alumni_records WHERE library_id = $1::uuid AND member_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, member.id],
    )) as Array<{ id: string }>;
    if (dupAlumni.length > 0) {
      throw new ManagerMembersDirectoryConflictException('Member has already been graduated to alumni.');
    }
    // OPS-02: Never refund/settle security deposit while member still owes unpaid fees/fines or holds unreleased assets.
    if (input.depositStatus === 'REFUNDED' || input.depositStatus === 'SETTLED') {
      const fineRows = (await manager.query(
        `SELECT COALESCE(SUM(GREATEST(amount_minor - waived_minor - COALESCE(paid_minor, 0), 0)), 0)::bigint::text AS unpaid_fine_minor
           FROM public.manager_fines
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
            AND currency = $4 AND status::text IN ('PENDING', 'PARTIAL', 'OVERDUE') AND deleted_at IS NULL`,
        [libraryId, member.branch_id, member.id, member.currency || 'INR'],
      )) as Array<{ unpaid_fine_minor?: string }>;
      const unpaidFineMinor = BigInt(fineRows[0]?.unpaid_fine_minor ?? '0');
      if (BigInt(member.due_fee_minor || '0') > 0n || unpaidFineMinor > 0n) {
        throw new ManagerMembersDirectoryConflictException('Member has pending unpaid fees or fines. Collect dues or adjust deposit in Finance before refunding on graduation.');
      }
      if (!input.releaseSeat && (member.seat_id || member.locker_id)) {
        throw new ManagerMembersDirectoryConflictException('Release assigned seat and locker before refunding or settling the security deposit on graduation.');
      }
    }
    const actorUuid = actor.actorId && UUID_RE.test(actor.actorId.trim()) ? actor.actorId.trim().toLowerCase() : null;
    const depRes = await settleHeldDepositsOnGraduation(manager, {
      libraryId, branchId: member.branch_id, memberId: member.id,
      leftDate: input.leftDate, currency: member.currency || 'INR', actorId: actorUuid, depositStatus: input.depositStatus,
    });
    await manager.query(
      `INSERT INTO public.manager_alumni_records (
        id, library_id, branch_id, member_id, left_date, duration_label, exam_name,
        designation, testimonial, current_status, deposit_settlement_status, deposit_amount_minor, currency
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6, $7, $8, $9,
        $10::public.manager_alumni_records_current_status_enum,
        $11::public.manager_alumni_records_deposit_settlement_status_enum, $12::bigint, $13)
      ON CONFLICT (library_id, member_id) WHERE deleted_at IS NULL DO UPDATE SET
        left_date = EXCLUDED.left_date, duration_label = EXCLUDED.duration_label, exam_name = EXCLUDED.exam_name,
        designation = EXCLUDED.designation, testimonial = EXCLUDED.testimonial, current_status = EXCLUDED.current_status,
        deposit_settlement_status = EXCLUDED.deposit_settlement_status, deposit_amount_minor = EXCLUDED.deposit_amount_minor,
        deleted_at = NULL, updated_at = NOW()`,
      [randomUUID(), libraryId, member.branch_id, member.id, input.leftDate, input.duration, input.exam, input.designation, input.testimonial, input.alumniStatus, input.depositStatus, depRes.totalDepositMinor.toString(), member.currency || 'INR'],
    );
    const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [
      { eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.MEMBER_UPDATED, aggregateId: member.id, payload: { branchId: member.branch_id, status: 'EXPIRED', graduated: true } },
      ...depRes.outboxEvents,
    ];
    if (input.releaseSeat && member.seat_id) {
      outboxEvents.push(...(await swapMemberSeats(manager, libraryId, member.branch_id, member.seat_id, null, { memberId: member.id, shiftId: member.shift_id, lockerId: null, businessDate: input.leftDate, clearSeat: true })));
    }
    if (input.releaseSeat && member.locker_id) {
      outboxEvents.push(...(await swapMemberLockers(manager, libraryId, member.branch_id, member.id, member.locker_id, null, true, input.leftDate, actorUuid)));
    }
    await manager.query(
      `UPDATE public.manager_payment_promises
          SET status = 'BROKEN'::public.manager_payment_promises_status_enum,
              notes = CASE WHEN notes IS NULL OR BTRIM(notes) = '' THEN 'Closed automatically on member graduation'
                WHEN POSITION('graduation' IN LOWER(notes)) > 0 THEN notes ELSE LEFT(notes || ' | Closed on member graduation', 255) END,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid AND deleted_at IS NULL
          AND status IN ('PENDING'::public.manager_payment_promises_status_enum, 'OVERDUE'::public.manager_payment_promises_status_enum)`,
      [libraryId, member.branch_id, member.id],
    );
    await upsertMemberTrustScoreTx(manager, libraryId, member.branch_id, member.id);
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET status = 'EXPIRED', revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status = 'ACTIVE' AND deleted_at IS NULL`,
      [libraryId, member.branch_id, member.id],
    );
    await manager.query(
      `UPDATE public.admin_members SET status = 'EXPIRED'::public.admin_members_status_enum,
          seat_id = CASE WHEN $3::boolean THEN NULL ELSE seat_id END, locker_id = CASE WHEN $3::boolean THEN NULL ELSE locker_id END,
          revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, input.releaseSeat, member.id],
    );
    const retainedSeatId = !input.releaseSeat && member.seat_id ? member.seat_id : null;
    const retainedLockerId = !input.releaseSeat && member.locker_id ? member.locker_id : null;
    await recordDirectoryAuditAndOutbox(manager, {
      actor, libraryId, resourceId: member.id, operation: 'MEMBER_GRADUATED',
      detail: retainedSeatId || retainedLockerId
        ? `Member graduated (${input.alumniStatus}) — seat/locker retained intentionally`
        : `Member graduated (${input.alumniStatus})`,
      oldValue: { status: member.status },
      newValue: {
        status: 'EXPIRED', leftDate: input.leftDate, depositStatus: input.depositStatus,
        depositAmountMinor: depRes.totalDepositMinor.toString(),
        releaseSeat: input.releaseSeat,
        ...(retainedSeatId ? { retainedSeatId } : {}),
        ...(retainedLockerId ? { retainedLockerId } : {}),
      },
      outboxEvents,
    });
    return this.readRepo.getMemberById(manager, libraryId, member.id, actor);
  }

  private async lockMember(manager: EntityManager, libraryId: string, memberId: string, actor: ManagerDirectoryActorContext) {
    const rows = (await manager.query(
      `SELECT id, branch_id, plan_id, seat_id, shift_id, locker_id, currency, status::text AS status, COALESCE(due_fee_minor, 0)::text AS due_fee_minor, join_date::text AS join_date, expiry_date::text AS expiry_date
         FROM public.admin_members WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, memberId],
    )) as Array<{ id: string; branch_id: string; plan_id: string | null; seat_id: string | null; shift_id: string | null; locker_id: string | null; currency: string; status: string; due_fee_minor: string; join_date: string | null; expiry_date: string | null }>;
    const member = rows[0];
    if (!member) throw new ManagerMembersDirectoryNotFoundException('Member not found');
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) throw new ManagerMembersDirectoryForbiddenException('Cross-branch access denied');
    return member;
  }
}
