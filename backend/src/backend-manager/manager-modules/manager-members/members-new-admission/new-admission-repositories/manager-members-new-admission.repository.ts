// RESPONSIBILITY: Transactional write SQL repository for new admission with locks, revision+1, audit, and outbox.
// FLOW: ManagerMembersNewAdmissionService -> ManagerMembersNewAdmissionRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { assertManualDiscountWithinPolicy } from '@/core/authorization/core-discount-policy.helper.js';
import { MANAGER_NEW_ADMISSION_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import {
  ManagerNewAdmissionConflictException,
  ManagerNewAdmissionForbiddenException,
  ManagerNewAdmissionNotFoundException,
  ManagerNewAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';
import { ManagerMembersNewAdmissionMapper } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-mappers/manager-members-new-admission.mapper.js';
import {
  applyConfiguredReferralBonusOnAdmissionTx,
  insertAdmissionFinancialsAndEnquiry,
  recordAdmissionAuditAndOutbox,
  toAdmUuidOrNull,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-audit.helper.js';
import { ManagerMembersNewAdmissionRepositoryBase } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-base.repository.js';
import {
  resolvePlanShiftPriceMinor,
  validateAndNormalizeAdmissionAmounts,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-bill-guard.helper.js';
import { resolveActiveReferrer } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-enquiry.helper.js';
import {
  computeAuthoritativeGrossMinor,
  isReservedCabinSeat,
  lockAndValidateAdmission,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-lock.helper.js';
import { parseRupeeToMinorBigInt } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-money.helper.js';
import {
  SQL_INSERT_SEAT_HISTORY,
  SQL_OCCUPY_LOCKER,
  SQL_OCCUPY_SEAT,
  SQL_QUERY_3,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-sql.constants.js';
import {
  addUtcDaysIso,
  normalizeAdmPaymentMode,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-services/manager-members-new-admission-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerNewAdmissionMemberDomain } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import type { CreateManagerNewAdmissionDto } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';
import type { InsertedMemberRow } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-rows.types.js';
import type {
  AdmissionOutboxEventItem,
  ManagerAdmissionActorContext,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-types/manager-members-new-admission.types.js';

/** [Scope: TENANT_DB] manager-members-new-admission.repository implementation. */
@Injectable()
export class ManagerMembersNewAdmissionRepository extends ManagerMembersNewAdmissionRepositoryBase {
  private async applyCouponIfProvided(
    manager: EntityManager, libraryId: string, dto: CreateManagerNewAdmissionDto,
    expectedGrossMinor: bigint, currency: string, joinDate: string, outboxEvents: AdmissionOutboxEventItem[],
  ): Promise<{ appliedCouponId: string | null; validatedCouponDiscountMinor: bigint }> {
    if (!dto.couponId && !dto.couponCode?.trim()) return { appliedCouponId: null, validatedCouponDiscountMinor: 0n };
    let codeToValidate = dto.couponCode?.trim() ?? '';
    if (!codeToValidate && dto.couponId) {
      const cRows = (await manager.query(
        `SELECT code FROM public.admin_coupons WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
        [libraryId, dto.couponId],
      )) as Array<{ code: string }>;
      if (!cRows[0]) throw new ManagerNewAdmissionNotFoundException('Selected coupon was not found');
      codeToValidate = cRows[0].code;
    }
    const validated = await this.validateCoupon(
      manager, libraryId, { code: codeToValidate, branchId: dto.branchId, amountMinor: Number(expectedGrossMinor) }, true, joinDate,
      { expectedCurrency: currency, expectedCouponId: dto.couponId },
    );
    if (BigInt(validated.discountMinor) <= 0n) {
      throw new ManagerNewAdmissionValidationException('Coupon does not apply any discount to this admission.');
    }
    await manager.query(
      `UPDATE public.admin_coupons SET used_count = used_count + 1, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, validated.couponId],
    );
    outboxEvents.push({ eventType: MANAGER_NEW_ADMISSION_EVENTS.COUPON_UPDATED, aggregateId: validated.couponId, payload: { couponId: validated.couponId, branchId: dto.branchId } });
    return { appliedCouponId: validated.couponId, validatedCouponDiscountMinor: BigInt(validated.discountMinor) };
  }

  async admitMember(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerNewAdmissionDto,
    admissionGroupId?: string,
    actor: ManagerAdmissionActorContext = {},
    businessDate?: string,
  ): Promise<ManagerNewAdmissionMemberDomain> {
    if (actor.actorBranchId && dto.branchId !== actor.actorBranchId) {
      throw new ManagerNewAdmissionForbiddenException('Cross-branch access denied');
    }
    const paymentMode = normalizeAdmPaymentMode(dto.paymentMode);
    const branchExists = await this.branchBelongsToLibrary(manager, libraryId, dto.branchId);
    const { plan, seat, shiftName, primaryShiftMonthlyMinor, extraShiftMonthlyMinor, shiftCount, extraIds, lockerMonthlyRentMinor } =
      await lockAndValidateAdmission(manager, libraryId, dto, branchExists);
    const joinDate = businessDate ?? (await this.resolveTenantBusinessDate(manager, libraryId));
    const durationDays = plan ? (plan.duration_days || 30) : Math.max(1, Math.min(730, Math.trunc(dto.durationDays ?? 30)));
    const expiryDate = addUtcDaysIso(joinDate, durationDays);
    const planShiftMode = String(plan?.shift_selection_mode ?? 'ALL_SHIFTS').toUpperCase();
    const isShiftBoundPlan = Boolean(plan && Array.isArray(plan.applicable_shift_ids) && plan.applicable_shift_ids.length > 0 && planShiftMode !== 'ALL_SHIFTS');
    // ALL_COMBO plans bundle all bound shifts at one flat authoritative price — never override with a single shift rate.
    const effectivePlanPriceMinor = plan
      ? (isShiftBoundPlan && planShiftMode === 'ALL_COMBO'
          ? plan.price_minor
          : resolvePlanShiftPriceMinor(plan.price_minor, plan.shift_rates_minor, shiftName))
      : null;
    const currency = (plan?.currency || 'INR').toUpperCase();
    const expectedGrossMinor = await computeAuthoritativeGrossMinor(
      manager, libraryId, dto.branchId, durationDays, effectivePlanPriceMinor,
      primaryShiftMonthlyMinor, extraShiftMonthlyMinor, shiftCount,
      Boolean(dto.lockerId), isReservedCabinSeat(seat.seat_code, seat.zone_label), dto.registrationFeeMinor ?? 0,
      Boolean(dto.waiveRegistrationFee),
      isShiftBoundPlan,
      lockerMonthlyRentMinor,
    );
    const outboxEvents: AdmissionOutboxEventItem[] = [];
    const hasCoupon = Boolean(dto.couponId || dto.couponCode?.trim());
    const { appliedCouponId, validatedCouponDiscountMinor } = await this.applyCouponIfProvided(
      manager, libraryId, dto, expectedGrossMinor, currency, joinDate, outboxEvents,
    );
    const { paidBig, dueBig, discountBig, depositBig } = validateAndNormalizeAdmissionAmounts({
      amountPaidMinor: dto.amountPaidMinor, dueFeeMinor: dto.dueFeeMinor,
      discountMinor: dto.discountMinor, manualDiscountMinor: dto.manualDiscountMinor,
      securityDepositMinor: dto.securityDepositMinor, planPriceMinor: effectivePlanPriceMinor,
      expectedGrossMinor, validatedCouponDiscountMinor: hasCoupon ? validatedCouponDiscountMinor : null, hasCoupon,
    });
    if (dueBig > 0n && !dto.promiseDueDate) {
      throw new ManagerNewAdmissionValidationException('Promise due date is required when there is a pending due fee');
    }
    if (paidBig > 0n || depositBig > 0n) {
      const lockedDayRows = (await manager.query(
        `SELECT id FROM public.admin_daily_settlements
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
            AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
        [libraryId, dto.branchId, joinDate.slice(0, 10)],
      )) as Array<{ id: string }>;
      if (lockedDayRows.length > 0) {
        throw new ManagerNewAdmissionConflictException('Daily settlement for this date is APPROVED and locked; admission payments cannot be recorded.');
      }
    }
    const manualDiscountBig = BigInt(Math.max(0, Math.trunc(dto.manualDiscountMinor ?? 0)));
    if (manualDiscountBig > 0n) {
      const capRows = (await manager.query(
        `SELECT max_manual_discount_percent AS pct FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, dto.branchId],
      )) as Array<{ pct?: number | null }>;
      assertManualDiscountWithinPolicy({
        baseAmountMinor: expectedGrossMinor,
        manualDiscountMinor: manualDiscountBig,
        actorRole: actor.actorRole,
        branchOverridePct: capRows[0]?.pct ?? null,
      });
    }
    const feeStatus = dueBig > 0n ? 'DUE' : 'PAID';
    const actorUuid = toAdmUuidOrNull(actor.actorId);
    const memberCode = `SM-${randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase()}`;
    const memberId = randomUUID();
    const resolvedReferrerId = await resolveActiveReferrer(manager, libraryId, dto.branchId, dto.referredByMemberId, dto.referredBy);

    // admin_members.email is NOT NULL + unique active index (owner: admin-members-directory); RFC 2606 .invalid placeholder prevents collision.
    const rawInserted: unknown = await manager.query(SQL_QUERY_3, [
      memberId, libraryId, dto.branchId, memberCode, dto.fullName.trim(),
      dto.email?.trim().toLowerCase() || `${memberCode.toLowerCase()}@placeholder.invalid`, dto.phone.trim(),
      dto.planId ?? null, dto.shiftId, dto.seatId, dto.lockerId ?? null, feeStatus, joinDate, expiryDate,
      paidBig.toString(), dueBig.toString(), currency, dto.category?.trim() || null,
      dto.department?.trim() || null, dto.address?.trim() || null, dto.dob || null, dto.gender?.trim() || null,
      dto.parentPhone?.trim() || null, dto.parentEmail?.trim().toLowerCase() || null,
      resolvedReferrerId, admissionGroupId ?? null, JSON.stringify(dto.documents ?? []), dto.enquiryId ?? null,
      dto.parentName?.trim() || null,
      dto.bloodGroup?.trim() || null, dto.medicalIssues?.trim() || null, dto.disability?.trim() || null,
      extraIds,
    ]);
    const insertedRows = (Array.isArray(rawInserted) && Array.isArray(rawInserted[0]) ? rawInserted[0] : Array.isArray(rawInserted) ? rawInserted : []) as InsertedMemberRow[];

    await manager.query(SQL_OCCUPY_SEAT, [libraryId, dto.branchId, dto.seatId]);
    outboxEvents.push({ eventType: MANAGER_NEW_ADMISSION_EVENTS.MEMBER_CREATED, aggregateId: memberId, payload: { memberId, branchId: dto.branchId, seatId: dto.seatId, shiftId: dto.shiftId, additionalShiftIds: extraIds } });
    outboxEvents.push({ eventType: MANAGER_NEW_ADMISSION_EVENTS.SEAT_ALLOCATED, aggregateId: dto.seatId, payload: { seatId: dto.seatId, memberId, branchId: dto.branchId, shiftId: dto.shiftId } });
    await manager.query(SQL_INSERT_SEAT_HISTORY, [randomUUID(), libraryId, dto.branchId, dto.seatId, memberId, dto.shiftId, dto.lockerId ?? null, joinDate, durationDays]);
    if (dto.lockerId) {
      await manager.query(SQL_OCCUPY_LOCKER, [libraryId, dto.branchId, dto.lockerId, memberId, joinDate, expiryDate, actorUuid]);
      outboxEvents.push({ eventType: MANAGER_NEW_ADMISSION_EVENTS.LOCKER_UPDATED, aggregateId: dto.lockerId, payload: { lockerId: dto.lockerId, memberId, branchId: dto.branchId, status: 'OCCUPIED' } });
    }
    const { receiptNumber, paymentStatus } = await insertAdmissionFinancialsAndEnquiry(manager, {
      libraryId, branchId: dto.branchId, memberId, planId: dto.planId ?? null, shiftId: dto.shiftId,
      seatCode: seat.seat_code ?? null, joinDate, expiryDate, amountPaidMinor: paidBig, dueMinor: dueBig,
      discountMinor: discountBig, securityDepositMinor: depositBig, currency, paymentMode, appliedCouponId,
      promiseDueDate: dto.promiseDueDate, promiseRemarks: dto.promiseRemarks ?? null, paymentRemarks: dto.remarks?.trim() || null, enquiryId: dto.enquiryId, actorId: actorUuid, outboxEvents,
    });
    let referralId: string | null = null;
    if (resolvedReferrerId) {
      const ruleRows = (await manager.query(
        `SELECT config FROM public.admin_library_pricing_rules WHERE library_id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId],
      )) as Array<{ config: Record<string, unknown> | null }>;
      const bonusMinor = parseRupeeToMinorBigInt(ruleRows[0]?.config?.defaultReferralBonus);
      referralId = await applyConfiguredReferralBonusOnAdmissionTx(manager, {
        libraryId, branchId: dto.branchId, referrerMemberId: resolvedReferrerId,
        referredMemberName: dto.fullName.trim(), currency, joinDate, bonusMinor, outboxEvents,
      });
    }
    await recordAdmissionAuditAndOutbox(manager, {
      actor, libraryId, resourceId: memberId, detail: 'New member admitted',
      newValue: { branchId: dto.branchId, planId: dto.planId ?? null, durationDays, seatId: dto.seatId, lockerId: dto.lockerId ?? null, additionalShiftIds: extraIds, referralId, registrationFeeWaived: Boolean(dto.waiveRegistrationFee), amountPaidMinor: paidBig.toString(), dueMinor: dueBig.toString(), paymentStatus, paymentRemarks: dto.remarks?.trim() || null, promiseRemarks: dueBig > 0n && !dto.promiseDueDate ? (dto.promiseRemarks ?? null) : null, receiptNumber, businessDate: joinDate },
      outboxEvents,
    });
    return ManagerMembersNewAdmissionMapper.toMemberDomain(insertedRows[0]);
  }
}
