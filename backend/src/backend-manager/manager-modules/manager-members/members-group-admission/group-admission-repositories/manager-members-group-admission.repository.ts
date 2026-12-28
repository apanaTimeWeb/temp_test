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
@Injectable()
export class ManagerMembersGroupAdmissionRepository extends ManagerMembersGroupAdmissionRepositoryMid {
  private async lockAndValidateResources(
    manager: EntityManager,
    libraryId: string,
    input: ManagerGroupCreateInput,
  ): Promise<{ durationDays: number; currency: string; priceMinor: string }> {
    if (!(await this.branchBelongsToLibrary(manager, libraryId, input.branchId))) {
      throw new ManagerGroupAdmissionNotFoundException('Branch not found');
    }
    await assertGroupApplicantsNotBlacklisted(manager, libraryId, input.branchId, input.members, input.coordinatorPhone);
    await assertGroupPhonesNotActiveMembers(manager, libraryId, input.members);
    const planRows = (await manager.query(
      `SELECT id, name, duration_days, currency, price_minor::text AS price_minor,
              applicable_shift_ids, COALESCE(NULLIF(BTRIM(shift_selection_mode), ''), 'ALL_SHIFTS') AS shift_selection_mode
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND status = 'ACTIVE'::public.admin_membership_plans_status_enum AND deleted_at IS NULL
          AND (NULLIF(BTRIM(COALESCE(branch_applicability, '')), '') IS NULL
            OR LOWER(BTRIM(branch_applicability)) IN ('all', 'all branches')
            OR LOWER(BTRIM(branch_applicability)) = LOWER($3::text)
            OR LOWER(BTRIM(branch_applicability)) = COALESCE((SELECT LOWER(BTRIM(b.name)) FROM public.branches b WHERE b.id = $3::uuid AND b.library_id = $1::uuid AND b.deleted_at IS NULL LIMIT 1), ''))
        LIMIT 1 FOR UPDATE`,
      [libraryId, input.planId, input.branchId],
    )) as Array<{
      id: string;
      name?: string;
      duration_days: number;
      currency: string;
      price_minor?: string;
      applicable_shift_ids?: unknown;
      shift_selection_mode?: string;
    }>;
    const plan = planRows[0];
    if (!plan) throw new ManagerGroupAdmissionNotFoundException('Active membership plan not found');

    const boundShiftIds = Array.isArray(plan.applicable_shift_ids)
      ? plan.applicable_shift_ids.map((x) => String(x ?? '').trim()).filter(Boolean)
      : [];
    const shiftMode = (plan.shift_selection_mode ?? 'ALL_SHIFTS').trim().toUpperCase();
    if (boundShiftIds.length > 0 && shiftMode !== 'ALL_SHIFTS') {
      if (shiftMode === 'ALL_COMBO' && boundShiftIds.length > 1) {
        throw new ManagerGroupAdmissionConflictException(
          `Plan "${plan.name ?? input.planId}" is a multi-shift combo bundle and cannot be used in single-shift group admission`,
        );
      }
      const mismatched = input.members.find((m) => !boundShiftIds.includes(m.shiftId.trim()));
      if (mismatched) {
        throw new ManagerGroupAdmissionConflictException(
          `Member "${mismatched.fullName}" shift is not eligible for plan "${plan.name ?? input.planId}"`,
        );
      }
    }

    const seatIds = input.members.map((m) => m.seatId);
    if (new Set(seatIds).size !== seatIds.length) throw new ManagerGroupAdmissionConflictException('Duplicate seatIds in group admission payload');
    const phones = input.members.map((m) => m.phone);
    if (new Set(phones).size !== phones.length) throw new ManagerGroupAdmissionConflictException('Duplicate member phones in group admission payload');

    const seatRows = (await manager.query(SQL_QUERY_3, [libraryId, input.branchId, seatIds])) as Array<{ id: string; status: string }>;
    if (seatRows.length !== seatIds.length) throw new ManagerGroupAdmissionNotFoundException('One or more selected seats do not exist in this branch');
    const busySeat = seatRows.find((s) => s.status !== 'FREE');
    if (busySeat) throw new ManagerGroupAdmissionConflictException(`Seat ${busySeat.id} is not available`);

    const uniqueShiftIds = Array.from(new Set(input.members.map((m) => m.shiftId)));
    const shiftRows = (await manager.query(SQL_CHECK_SHIFTS, [libraryId, input.branchId, uniqueShiftIds])) as Array<{ id: string }>;
    if (shiftRows.length !== uniqueShiftIds.length) throw new ManagerGroupAdmissionNotFoundException('One or more selected shifts are missing or inactive in this branch');

    const lockerIds = input.members.map((m) => m.lockerId).filter((id): id is string => Boolean(id));
    if (new Set(lockerIds).size !== lockerIds.length) throw new ManagerGroupAdmissionConflictException('Duplicate lockerIds in group admission payload');
    if (lockerIds.length > 0) {
      const lockerRows = (await manager.query(SQL_LOCK_LOCKERS, [libraryId, input.branchId, lockerIds])) as Array<{ id: string; status: string }>;
      if (lockerRows.length !== lockerIds.length) throw new ManagerGroupAdmissionNotFoundException('One or more selected lockers do not exist in this branch');
      const busyLocker = lockerRows.find((l) => l.status !== 'FREE');
      if (busyLocker) throw new ManagerGroupAdmissionConflictException(`Locker ${busyLocker.id} is not available`);
    }
    return { durationDays: plan.duration_days || 30, currency: (plan.currency || 'INR').toUpperCase(), priceMinor: plan.price_minor ?? '0' };
  }

  async createGroupAdmission(
    manager: EntityManager,
    libraryId: string,
    input: ManagerGroupCreateInput,
    actor: ManagerGroupActorContext = {},
  ): Promise<ManagerGroupAdmissionDomain> {
    if (actor.actorBranchId && input.branchId !== actor.actorBranchId) throw new ManagerGroupAdmissionForbiddenException('Cross-branch access denied');
    const { durationDays, currency, priceMinor } = await this.lockAndValidateResources(manager, libraryId, input);
    const amounts = validateGroupBatchAmounts({
      planPriceMinor: priceMinor, memberCount: input.members.length,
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
    const expiryDate = addUtcDaysIso(joinDate, durationDays);
    const actorUuid = toGrpUuidOrNull(actor.actorId);
    const receiptBase = buildGroupReceiptBase(joinDate);

    const rawInserted: unknown = await manager.query(SQL_QUERY_4, [
      groupId, libraryId, input.branchId, input.groupName, input.organizationName, input.coordinatorName,
      input.coordinatorPhone, input.planId, input.members.length, amounts.discountMinor.toString(), amounts.paidMinor.toString(), currency,
    ]);
    const insertedGroupRows = (Array.isArray(rawInserted) && Array.isArray(rawInserted[0]) ? rawInserted[0] : Array.isArray(rawInserted) ? rawInserted : []) as ManagerGroupSqlRow[];

    const baseShares = splitAmountMinorBigInt(amounts.grossMinor, input.members.length);
    const discountShares = splitAmountMinorBigInt(amounts.discountMinor, input.members.length);
    const paidShares = splitAmountMinorBigInt(amounts.paidMinor, input.members.length);
    const enrolledMembers: ManagerGroupAdmissionMemberSummary[] = [];
    const outboxEvents: GroupOutboxEventItem[] = [];
    const receipts: string[] = [];

    for (let idx = 0; idx < input.members.length; idx += 1) {
      const item = input.members[idx];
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
        input.planId, item.shiftId, item.seatId, item.lockerId ?? null, joinDate, expiryDate,
        memberPaid.toString(), currency, groupId, memberFeeStatus, memberDue.toString(),
        item.gender ?? null, item.dob ?? null, item.department ?? null, item.address ?? null, item.parentPhone ?? null,
        item.bloodGroup ?? null, item.guardianName ?? null,
      ]);
      await manager.query(SQL_OCCUPY_SEAT, [libraryId, input.branchId, item.seatId]);
      outboxEvents.push({ eventType: MANAGER_GROUP_ADMISSION_EVENTS.MEMBER_CREATED, aggregateId: memberId, payload: { memberId, groupId, branchId: input.branchId, seatId: item.seatId, shiftId: item.shiftId } });
      outboxEvents.push({ eventType: MANAGER_GROUP_ADMISSION_EVENTS.SEAT_ALLOCATED, aggregateId: item.seatId, payload: { seatId: item.seatId, memberId, groupId, branchId: input.branchId, shiftId: item.shiftId } });
      if (item.lockerId) {
        await manager.query(SQL_OCCUPY_LOCKER, [libraryId, input.branchId, item.lockerId, memberId, joinDate, expiryDate, actorUuid]);
        outboxEvents.push({ eventType: MANAGER_GROUP_ADMISSION_EVENTS.LOCKER_UPDATED, aggregateId: item.lockerId, payload: { lockerId: item.lockerId, memberId, groupId, branchId: input.branchId, status: 'OCCUPIED' } });
      }
      await manager.query(SQL_INSERT_SEAT_HISTORY, [randomUUID(), libraryId, input.branchId, item.seatId, memberId, item.shiftId, item.lockerId ?? null, joinDate, durationDays]);
      await manager.query(SQL_QUERY_6, [
        randomUUID(), libraryId, input.branchId, memberId, input.planId, item.shiftId, joinDate, expiryDate,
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
    return this.mapGroup(insertedGroupRows[0], enrolledMembers);
  }
}
