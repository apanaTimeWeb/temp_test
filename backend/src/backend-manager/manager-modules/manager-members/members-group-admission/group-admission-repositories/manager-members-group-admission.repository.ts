// RESPONSIBILITY: Transactional group admission write repository with locks, authoritative bill check, per-member payments/ledger, audit, and outbox.
// FLOW: ManagerMembersGroupAdmissionService -> ManagerMembersGroupAdmissionRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { assertManualDiscountWithinPolicy } from '@/core/authorization/core-discount-policy.helper.js';
import { MANAGER_GROUP_ADMISSION_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-constants/manager-members-group-admission.constants.js';
import {
  ManagerGroupAdmissionConflictException,
  ManagerGroupAdmissionForbiddenException,
  ManagerGroupAdmissionNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';
import {
  recordGroupAdmissionAuditAndOutbox,
  toGrpUuidOrNull,
  type GroupOutboxEventItem,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-audit.helper.js';
import {
  buildGroupReceiptBase,
  postGroupMemberPaymentAndLedger,
  resolveGroupMemberUnitGrossMinor,
  validateGroupBatchAmounts,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-bill.helper.js';
import { ManagerMembersGroupAdmissionRepositoryMid } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-mid.repository.js';
import {
  assertGroupApplicantsNotBlacklisted,
  assertGroupPhonesNotActiveMembers,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.helper.js';
import {
  SQL_CHECK_SHIFTS,
  SQL_INSERT_SEAT_HISTORY,
  SQL_LOCK_LOCKERS,
  SQL_OCCUPY_LOCKER,
  SQL_OCCUPY_SEAT,
  SQL_QUERY_3,
  SQL_QUERY_4,
  SQL_QUERY_5,
  SQL_QUERY_6,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.constants.js';
import {
  addUtcDaysIso,
  splitAmountMinorBigInt,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-services/manager-members-group-admission-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerGroupAdmissionDomain,
  ManagerGroupAdmissionMemberSummary,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';
import type {
  ManagerGroupActorContext,
  ManagerGroupCreateInput,
  ManagerGroupSqlRow,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-types/manager-members-group-admission.types.js';

/** [Scope: TENANT_DB] manager-members-group-admission.repository implementation. */
type LockedGroupPlan = {
  id: string; name?: string; duration_days: number; currency: string; price_minor?: string;
  shift_rates_minor?: Record<string, unknown> | null; applicable_shift_ids?: unknown; shift_selection_mode?: string;
};

@Injectable()
export class ManagerMembersGroupAdmissionRepository extends ManagerMembersGroupAdmissionRepositoryMid {
  private async lockAndValidateResources(
    manager: EntityManager,
    libraryId: string,
    input: ManagerGroupCreateInput,
  ): Promise<{
    durationDays: number; currency: string; priceMinor: string;
    memberPlans: LockedGroupPlan[]; memberGrossMinors: bigint[];
  }> {
    if (!(await this.branchBelongsToLibrary(manager, libraryId, input.branchId))) {
      throw new ManagerGroupAdmissionNotFoundException('Branch not found');
    }
    await assertGroupApplicantsNotBlacklisted(manager, libraryId, input.branchId, input.members, input.coordinatorPhone);
    await assertGroupPhonesNotActiveMembers(manager, libraryId, input.members);
    const uniquePlanIds = Array.from(new Set([input.planId, ...input.members.map((m) => m.planId).filter((id): id is string => Boolean(id))]));
    const planById = new Map<string, LockedGroupPlan>();
    for (const planUuid of uniquePlanIds) {
      const planRows = (await manager.query(
        `SELECT id, name, duration_days, currency, price_minor::text AS price_minor, shift_rates_minor,
                applicable_shift_ids, COALESCE(NULLIF(BTRIM(shift_selection_mode), ''), 'ALL_SHIFTS') AS shift_selection_mode
           FROM public.admin_membership_plans
          WHERE library_id = $1::uuid AND id = $2::uuid
            AND status = 'ACTIVE'::public.admin_membership_plans_status_enum AND deleted_at IS NULL
            AND (NULLIF(BTRIM(COALESCE(branch_applicability, '')), '') IS NULL
              OR LOWER(BTRIM(branch_applicability)) IN ('all', 'all branches')
              OR LOWER(BTRIM(branch_applicability)) = LOWER($3::text)
              OR LOWER(BTRIM(branch_applicability)) = COALESCE((SELECT LOWER(BTRIM(b.name)) FROM public.branches b WHERE b.id = $3::uuid AND b.library_id = $1::uuid AND b.deleted_at IS NULL LIMIT 1), ''))
          LIMIT 1 FOR UPDATE`,
        [libraryId, planUuid, input.branchId],
      )) as LockedGroupPlan[];
      if (!planRows[0]) throw new ManagerGroupAdmissionNotFoundException('Active membership plan not found');
      planById.set(planUuid, planRows[0]);
    }
    const plan = planById.get(input.planId)!;
    const memberPlans = input.members.map((m) => planById.get(m.planId ?? input.planId) ?? plan);
    for (let i = 0; i < input.members.length; i += 1) {
      const mp = memberPlans[i];
      const boundIds = Array.isArray(mp.applicable_shift_ids) ? mp.applicable_shift_ids.map((x) => String(x ?? '').trim()).filter(Boolean) : [];
      const mode = (mp.shift_selection_mode ?? 'ALL_SHIFTS').trim().toUpperCase();
      if (boundIds.length > 0 && mode !== 'ALL_SHIFTS') {
        if (mode === 'ALL_COMBO' && boundIds.length > 1) {
          throw new ManagerGroupAdmissionConflictException(`Plan "${mp.name ?? mp.id}" is a multi-shift combo bundle and cannot be used in single-shift group admission`);
        }
        if (!boundIds.includes(input.members[i].shiftId.trim())) {
          throw new ManagerGroupAdmissionConflictException(`Member "${input.members[i].fullName}" shift is not eligible for plan "${mp.name ?? mp.id}"`);
        }
      }
    }

    const seatIds = input.members.map((m) => m.seatId);
    if (new Set(seatIds).size !== seatIds.length) throw new ManagerGroupAdmissionConflictException('Duplicate seatIds in group admission payload');
    const phones = input.members.map((m) => m.phone);
    if (new Set(phones).size !== phones.length) throw new ManagerGroupAdmissionConflictException('Duplicate member phones in group admission payload');

    const seatRows = (await manager.query(SQL_QUERY_3, [libraryId, input.branchId, seatIds])) as Array<{ id: string; seat_code?: string | null; zone_label?: string | null; status: string }>;
    if (seatRows.length !== seatIds.length) throw new ManagerGroupAdmissionNotFoundException('One or more selected seats do not exist in this branch');
    const busySeat = seatRows.find((s) => s.status !== 'FREE');
    if (busySeat) throw new ManagerGroupAdmissionConflictException(`Seat ${busySeat.id} is not available`);
    const seatById = new Map(seatRows.map((s) => [s.id, s]));

    const uniqueShiftIds = Array.from(new Set(input.members.map((m) => m.shiftId)));
    const shiftRows = (await manager.query(SQL_CHECK_SHIFTS, [libraryId, input.branchId, uniqueShiftIds])) as Array<{ id: string; name?: string | null }>;
    if (shiftRows.length !== uniqueShiftIds.length) throw new ManagerGroupAdmissionNotFoundException('One or more selected shifts are missing or inactive in this branch');
    const shiftById = new Map(shiftRows.map((sh) => [sh.id, sh]));

    const lockerIds = input.members.map((m) => m.lockerId).filter((id): id is string => Boolean(id));
    if (new Set(lockerIds).size !== lockerIds.length) throw new ManagerGroupAdmissionConflictException('Duplicate lockerIds in group admission payload');
    if (lockerIds.length > 0) {
      const lockerRows = (await manager.query(SQL_LOCK_LOCKERS, [libraryId, input.branchId, lockerIds])) as Array<{ id: string; status: string }>;
      if (lockerRows.length !== lockerIds.length) throw new ManagerGroupAdmissionNotFoundException('One or more selected lockers do not exist in this branch');
      const busyLocker = lockerRows.find((l) => l.status !== 'FREE');
      if (busyLocker) throw new ManagerGroupAdmissionConflictException(`Locker ${busyLocker.id} is not available`);
    }
    // OPS-06: Include optional locker fee, reserved cabin surcharge, and per-shift plan rate in authoritative gross.
    const ruleRows = (await manager.query(
      `SELECT config FROM public.admin_library_pricing_rules WHERE library_id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ config?: Record<string, unknown> | null }>;
    const cfg = ruleRows[0]?.config ?? null;
    const polRows = lockerIds.length > 0
      ? ((await manager.query(
          `SELECT monthly_rent_minor::bigint::text AS rent FROM public.admin_locker_policies
            WHERE library_id = $1::uuid AND (branch_id = $2::uuid OR branch_id IS NULL) AND deleted_at IS NULL
            ORDER BY CASE WHEN branch_id = $2::uuid THEN 0 ELSE 1 END ASC, id ASC LIMIT 1`,
          [libraryId, input.branchId],
        )) as Array<{ rent?: string | null }>)
      : [];
    const cfgLockerMinor = BigInt(Math.max(0, Math.round((Number(cfg?.lockerMonthlyFee ?? 0) || 0) * 100)));
    const lockerMonthlyMinor = polRows[0]?.rent !== undefined && polRows[0]?.rent !== null ? BigInt(polRows[0].rent) : cfgLockerMinor;
    const reservedCabinMonthlyMinor = BigInt(Math.max(0, Math.round((Number(cfg?.reservedSeatMonthlyFee ?? 0) || 0) * 100)));
    const memberGrossMinors = input.members.map((m, idx) => {
      const mp = memberPlans[idx];
      const baseMinor = mp.price_minor && /^\d+$/.test(String(mp.price_minor)) ? BigInt(mp.price_minor) : 0n;
      const seat = seatById.get(m.seatId);
      const shift = shiftById.get(m.shiftId);
      return resolveGroupMemberUnitGrossMinor({
        basePriceMinor: baseMinor, durationDays: mp.duration_days || 30,
        shiftSelectionMode: (mp.shift_selection_mode ?? 'ALL_SHIFTS').trim().toUpperCase(),
        shiftRatesMinor: mp.shift_rates_minor ?? null, shiftName: shift?.name ?? null,
        hasLocker: Boolean(m.lockerId), lockerMonthlyMinor,
        seatCode: seat?.seat_code ?? null, zoneLabel: seat?.zone_label ?? null,
        reservedCabinMonthlyMinor,
      });
    });
    return {
      durationDays: plan.duration_days || 30, currency: (plan.currency || 'INR').toUpperCase(),
      priceMinor: plan.price_minor ?? '0', memberPlans, memberGrossMinors,
    };
  }

  async createGroupAdmission(
    manager: EntityManager,
    libraryId: string,
    input: ManagerGroupCreateInput,
    actor: ManagerGroupActorContext = {},
  ): Promise<ManagerGroupAdmissionDomain> {
    if (actor.actorBranchId && input.branchId !== actor.actorBranchId) throw new ManagerGroupAdmissionForbiddenException('Cross-branch access denied');
    const { durationDays, currency, priceMinor, memberPlans, memberGrossMinors } = await this.lockAndValidateResources(manager, libraryId, input);
    const amounts = validateGroupBatchAmounts({
      planPriceMinor: priceMinor, memberCount: input.members.length, memberGrossMinors,
      discountMinor: input.discountMinor, amountPaidMinor: input.amountPaidMinor, dueFeeMinor: input.dueFeeMinor,
    });
    if (amounts.discountMinor > 0n) {
      const capRows = (await manager.query(
        `SELECT max_manual_discount_percent AS pct FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, input.branchId],
      )) as Array<{ pct?: number | null }>;
      assertManualDiscountWithinPolicy({
        baseAmountMinor: amounts.grossMinor,
        manualDiscountMinor: amounts.discountMinor,
        actorRole: actor.actorRole,
        branchOverridePct: capRows[0]?.pct ?? null,
      });
    }
    const groupId = randomUUID();
    const joinDate = input.businessDate;
    const actorUuid = toGrpUuidOrNull(actor.actorId);
    const receiptBase = buildGroupReceiptBase(joinDate);

    const rawInserted: unknown = await manager.query(SQL_QUERY_4, [
      groupId, libraryId, input.branchId, input.groupName, input.organizationName, input.coordinatorName,
      input.coordinatorPhone, input.planId, input.members.length, amounts.discountMinor.toString(), amounts.paidMinor.toString(), currency,
    ]);
    const insertedGroupRows = (Array.isArray(rawInserted) && Array.isArray(rawInserted[0]) ? rawInserted[0] : Array.isArray(rawInserted) ? rawInserted : []) as ManagerGroupSqlRow[];

    const baseShares = amounts.grossMinor > 0n && memberGrossMinors.reduce((a, b) => a + b, 0n) === amounts.grossMinor
      ? memberGrossMinors
      : splitAmountMinorBigInt(amounts.grossMinor, input.members.length);
    const discountShares = splitAmountMinorBigInt(amounts.discountMinor, input.members.length);
    const paidShares = splitAmountMinorBigInt(amounts.paidMinor, input.members.length);
    const enrolledMembers: ManagerGroupAdmissionMemberSummary[] = [];
    const outboxEvents: GroupOutboxEventItem[] = [];
    const receipts: string[] = [];

    for (let idx = 0; idx < input.members.length; idx += 1) {
      const item = input.members[idx];
      const memberPlan = memberPlans[idx];
      const memberDays = memberPlan?.duration_days || durationDays;
      const memberExpiryDate = addUtcDaysIso(joinDate, memberDays);
      const memberPlanId = memberPlan?.id ?? input.planId;
      const memberBase = baseShares[idx];
      const memberDisc = discountShares[idx];
      const memberNet = memberBase >= memberDisc ? memberBase - memberDisc : 0n;
      const memberPaid = paidShares[idx] > memberNet ? memberNet : paidShares[idx];
      const memberDue = memberNet - memberPaid;
      const memberFeeStatus = memberDue > 0n ? 'DUE' : 'PAID';
      const memberId = randomUUID();
      const memberCode = `SM-${randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase()}`;
      // admin_members.email is NOT NULL + unique active index (owner: admin-members-directory); RFC 2606 .invalid prevents collision.
      const memberEmail = item.email ?? `${memberCode.toLowerCase()}@placeholder.invalid`;

      await manager.query(SQL_QUERY_5, [
        memberId, libraryId, input.branchId, memberCode, item.fullName, memberEmail, item.phone,
        memberPlanId, item.shiftId, item.seatId, item.lockerId ?? null, joinDate, memberExpiryDate,
        memberPaid.toString(), currency, groupId, memberFeeStatus, memberDue.toString(),
        item.gender ?? null, item.dob ?? null, item.department ?? null, item.address ?? null, item.parentPhone ?? null,
        item.bloodGroup ?? null, item.guardianName ?? null,
      ]);
      await manager.query(SQL_OCCUPY_SEAT, [libraryId, input.branchId, item.seatId]);
      outboxEvents.push({ eventType: MANAGER_GROUP_ADMISSION_EVENTS.MEMBER_CREATED, aggregateId: memberId, payload: { memberId, groupId, branchId: input.branchId, seatId: item.seatId, shiftId: item.shiftId } });
      outboxEvents.push({ eventType: MANAGER_GROUP_ADMISSION_EVENTS.SEAT_ALLOCATED, aggregateId: item.seatId, payload: { seatId: item.seatId, memberId, groupId, branchId: input.branchId, shiftId: item.shiftId } });
      if (item.lockerId) {
        await manager.query(SQL_OCCUPY_LOCKER, [libraryId, input.branchId, item.lockerId, memberId, joinDate, memberExpiryDate, actorUuid]);
        outboxEvents.push({ eventType: MANAGER_GROUP_ADMISSION_EVENTS.LOCKER_UPDATED, aggregateId: item.lockerId, payload: { lockerId: item.lockerId, memberId, groupId, branchId: input.branchId, status: 'OCCUPIED' } });
      }
      await manager.query(SQL_INSERT_SEAT_HISTORY, [randomUUID(), libraryId, input.branchId, item.seatId, memberId, item.shiftId, item.lockerId ?? null, joinDate, memberDays]);
      await manager.query(SQL_QUERY_6, [
        randomUUID(), libraryId, input.branchId, memberId, memberPlanId, item.shiftId, joinDate, memberExpiryDate,
        memberBase.toString(), currency, memberDisc.toString(), memberNet.toString(), memberPaid.toString(), memberDue.toString(),
      ]);
      const rcp = await postGroupMemberPaymentAndLedger(manager, {
        libraryId, branchId: input.branchId, groupId, groupName: input.groupName, memberId, joinDate, currency,
        paymentMode: item.paymentMode ?? input.paymentMode, receivedBy: actorUuid ?? 'Manager', receiptBase, memberIndex: idx,
        baseMinor: memberBase, discountMinor: memberDisc, paidMinor: memberPaid, dueMinor: memberDue, outboxEvents,
      });
      if (rcp) receipts.push(rcp);
      enrolledMembers.push({ id: memberId, smartId: memberCode, name: item.fullName, phone: item.phone, seatId: item.seatId, shiftId: item.shiftId, status: 'ACTIVE' });
    }

    await recordGroupAdmissionAuditAndOutbox(manager, {
      actor, libraryId, resourceId: groupId, detail: `Group admission created (${String(enrolledMembers.length)} members)`,
      newValue: { branchId: input.branchId, planId: input.planId, memberCount: enrolledMembers.length, grossMinor: amounts.grossMinor.toString(), discountMinor: amounts.discountMinor.toString(), totalFeeMinor: amounts.paidMinor.toString(), dueMinor: amounts.dueMinor.toString(), currency, paymentMode: input.paymentMode, receipts, businessDate: joinDate },
      outboxEvents,
    });
    return this.mapGroup({ ...insertedGroupRows[0], due_minor: amounts.dueMinor.toString() }, enrolledMembers);
  }
}
