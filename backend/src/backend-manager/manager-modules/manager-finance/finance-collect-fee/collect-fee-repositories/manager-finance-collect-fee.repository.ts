// RESPONSIBILITY: Transactional SQL write repository for manager fee collection, coupon consumption, and balance updates.
// FLOW: ManagerFinanceCollectFeeService -> ManagerFinanceCollectFeeRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerFinanceCollectFeeForbiddenException,
  ManagerFinanceCollectFeeNotFoundException,
  ManagerFinanceCollectFeeValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';
import {
  bigIntMinorToSafeNumber,
  computeCouponCreditMinor,
  parseSafeMinorBigInt,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-mappers/manager-finance-collect-fee.mapper.js';
import {
  recordMemberAutoReinstatedAudit,
  recordPaymentAuditAndOutbox,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-audit.helper.js';
import {
  assertMonthlyCycleCoverage,
  computeExpectedCycleGrossMinor,
  computeNonFineNonTuitionCompositeMinor,
  extendMemberLockerExpiryTx,
  getPaidLockerCompositeAmountMinor,
  resolveCycleBounds,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-cycle.helper.js';
import { ManagerFinanceCollectFeeReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-read.repository.js';
import {
  fulfillLinkedPromiseAndTrustTx,
  isMemberPhoneBlacklistedTx,
  postPaymentRevenueJournalTx,
  settleOpenFinesFifoTx,
  upsertPartialPaymentPromiseTx,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-settlement.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerCollectFeeCouponValidationDomain,
  ManagerCollectFeeReceiptDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';
import type {
  ManagerCollectFeeActorContext,
  ManagerCollectFeeLockedMemberRow,
  ManagerCollectFeeWriteInput,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-types/manager-finance-collect-fee.types.js';

@Injectable()
export class ManagerFinanceCollectFeeRepository {
  constructor(private readonly readRepo: ManagerFinanceCollectFeeReadRepository) {}

  /** Collects fee atomically with FOR UPDATE locks, BigInt math, renewal/locker period updates, split journals, audit, and outbox. */
  async collectFee(
    manager: EntityManager,
    libraryId: string,
    input: ManagerCollectFeeWriteInput,
    actor: ManagerCollectFeeActorContext,
  ): Promise<ManagerCollectFeeReceiptDomain> {
    const member = await this.lockMember(manager, libraryId, input.memberId, actor);
    const coupon = await this.applyCouponIfPresent(manager, libraryId, member, input, actor);
    const paymentId = randomUUID();
    const receiptNumber = `RCP-${input.businessDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const currency = member.currency || 'INR';
    const isFineOnly = input.collectionType === 'fine';
    const rawAmountBig = BigInt(input.amountMinor);
    const rawLateFeeBig = BigInt(input.lateFeeMinor);
    // For fine-only collections, route the full amount into lateFeeBig so open fines settle FIFO and tuition due is untouched.
    const amountBig = isFineOnly ? 0n : rawAmountBig;
    const lateFeeBig = isFineOnly ? rawLateFeeBig + rawAmountBig : rawLateFeeBig;
    const collectedTotalBig = amountBig + lateFeeBig;
    const prevDueBig = parseSafeMinorBigInt(member.due_fee_minor_text, 'due_fee_minor');
    const prevPaidBig = parseSafeMinorBigInt(member.total_paid_minor_text, 'total_paid_minor');
    const rawCouponCreditBig = !isFineOnly && coupon ? computeCouponCreditMinor(coupon.discountType, coupon.discountValue, input.amountMinor, currency) : 0n;
    // Cap coupon credit against existing due_fee_minor so zero-due payments never debit bogus expense/AR entries.
    const couponCreditBig = rawCouponCreditBig > prevDueBig ? prevDueBig : rawCouponCreditBig;
    const monthsCount = Math.max(1, Math.min(36, input.monthsToRenew ?? 1));
    const expectedCycleGrossBig = computeExpectedCycleGrossMinor(
      member.plan_price_minor_text,
      member.plan_duration_days,
      monthsCount,
    );
    const nonTuitionCompositeBig = computeNonFineNonTuitionCompositeMinor(input.compositeItems);
    const tuitionPaidBig = amountBig > nonTuitionCompositeBig ? amountBig - nonTuitionCompositeBig : 0n;
    const coveredCycleBig = tuitionPaidBig + rawCouponCreditBig;
    // Reject tampered/underpaid monthly payments so a Rs 1 payment can never extend expiry_date by a full cycle.
    assertMonthlyCycleCoverage({
      collectionType: input.collectionType,
      coveredCycleBig,
      expectedCycleGrossBig,
      monthsCount,
    });

    const isPartialCollection = input.collectionType === 'partial';
    const partialFallbackTarget =
      input.targetAmountMinor && input.targetAmountMinor > 0
        ? BigInt(input.targetAmountMinor)
        : expectedCycleGrossBig;
    const targetBig = isPartialCollection && prevDueBig === 0n && partialFallbackTarget > 0n
      ? partialFallbackTarget
      : prevDueBig;
    const effectiveDueCreditBig = isPartialCollection && prevDueBig === 0n ? rawCouponCreditBig : couponCreditBig;
    // Note: promisedDate is optional on partial payments; due_fee_minor remains accurate and expiry_date is never extended.
    const nextDueBig = targetBig > amountBig + effectiveDueCreditBig ? targetBig - (amountBig + effectiveDueCreditBig) : 0n;
    const nextFeeStatus = nextDueBig === 0n ? 'PAID' : 'DUE';

    const isRenewalCycle = input.collectionType === 'monthly' && input.amountMinor > 0;
    const isLockerCycle = input.collectionType === 'locker' && input.amountMinor > 0;
    const { billingMonthStart, computedPeriodStart, computedPeriodEnd } = resolveCycleBounds(input, member.expiry_date, monthsCount);

    const cycleTags = [
      input.collectionType ? `Type:${input.collectionType}` : null,
      input.billingMonth ? `Cycle:${input.billingMonth}` : null,
      input.monthsToRenew && input.monthsToRenew > 1 ? `Months:${input.monthsToRenew}` : null,
      input.compositeItems?.length ? `Items:${input.compositeItems.map((i) => `${i.label}=${i.amountMinor}`).join(';')}` : null,
    ].filter(Boolean);
    const enrichedRemark = (cycleTags.length > 0 ? `${input.remark} | ${cycleTags.join(' | ')}` : input.remark).slice(0, 255);
    await manager.query(
      `INSERT INTO public.admin_payments (id, library_id, branch_id, receipt_number, member_id, coupon_id, payment_date, amount_minor, late_fee_minor, currency, mode, txn_id, received_by, status, remark, plan_name, shift_name, period_start, period_end, line_items)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::uuid, $7::date, $8::bigint, $9::bigint, $10, $11::public.admin_payments_mode_enum, $12, $13, 'PAID'::public.admin_payments_status_enum, $14, $15, $16, $17::date, $18::date, $19::jsonb)`,
      [
        paymentId, libraryId, member.branch_id, receiptNumber, member.id, coupon?.couponId ?? null, input.businessDate,
        amountBig.toString(), lateFeeBig.toString(), currency, input.mode, input.txnId ?? null, input.receivedBy, enrichedRemark,
        member.plan_name ?? null, member.shift_name ?? null, computedPeriodStart, computedPeriodEnd,
        input.compositeItems?.length ? JSON.stringify(input.compositeItems) : null,
      ],
    );

    await postPaymentRevenueJournalTx(
      manager,
      { libraryId, branchId: member.branch_id, paymentId, businessDate: input.businessDate, mode: input.mode, amountBig, lateFeeBig, currency },
      randomUUID(),
      randomUUID,
    );
    if (couponCreditBig > 0n) {
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $7::uuid, 'PAYMENT_DISCOUNT', $8::uuid, $9::date, $3::uuid, 'COUPON_DISCOUNT_EXPENSE', 'DEBIT', $4::bigint, $5),
                ($6::uuid, $2::uuid, $7::uuid, 'PAYMENT_DISCOUNT', $8::uuid, $9::date, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, randomUUID(), couponCreditBig.toString(), currency, randomUUID(), member.branch_id, paymentId, input.businessDate],
      );
    }

    const memberStatusUpper = String(member.status ?? '').toUpperCase();
    const shouldCheckBlacklist =
      (nextDueBig === 0n && prevDueBig > 0n && memberStatusUpper === 'SUSPENDED')
      || (isRenewalCycle && (memberStatusUpper === 'EXPIRED' || memberStatusUpper === 'SUSPENDED'));
    const isBlacklisted = shouldCheckBlacklist
      ? await isMemberPhoneBlacklistedTx(manager, libraryId, member.branch_id, member.phone)
      : false;
    const allowAutoReactivate =
      ((nextDueBig === 0n && prevDueBig > 0n) || (isRenewalCycle && memberStatusUpper !== 'BLOCKED')) && !isBlacklisted;
    const extendedExpiry = isRenewalCycle && computedPeriodEnd ? computedPeriodEnd : null;

    await manager.query(
      `UPDATE public.admin_members
          SET total_paid_minor = COALESCE(total_paid_minor, 0) + $3::bigint,
              due_fee_minor = $4::bigint, fee_status = $5::public.admin_members_fee_status_enum,
              expiry_date = CASE WHEN $8::date IS NOT NULL AND (expiry_date IS NULL OR $8::date > expiry_date) THEN $8::date ELSE expiry_date END,
              status = (CASE WHEN $7::boolean AND status::text IN ('SUSPENDED', 'EXPIRED') THEN 'ACTIVE' ELSE status::text END)::public.admin_members_status_enum,
              consecutive_absent_days = CASE WHEN $7::boolean AND status::text = 'SUSPENDED' THEN 0 ELSE consecutive_absent_days END,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $6::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, member.id, collectedTotalBig.toString(), nextDueBig.toString(), nextFeeStatus, member.branch_id, allowAutoReactivate, extendedExpiry],
    );
    if (allowAutoReactivate && memberStatusUpper === 'SUSPENDED') {
      await recordMemberAutoReinstatedAudit(manager, {
        actor,
        libraryId,
        branchId: member.branch_id,
        memberId: member.id,
        paymentId,
        receiptNumber,
        previousStatus: memberStatusUpper,
      });
    }
    const lockerCompositeMinorBig = getPaidLockerCompositeAmountMinor(input.compositeItems);
    const paidCompositeLocker = lockerCompositeMinorBig > 0n && amountBig >= lockerCompositeMinorBig;
    const shouldExtendLocker =
      Boolean(member.locker_id)
      && amountBig > 0n
      && (isLockerCycle || paidCompositeLocker);
    if (shouldExtendLocker && member.locker_id) {
      const lockerFallbackEnd = computedPeriodEnd ?? (
        input.periodEnd ?? resolveCycleBounds({ ...input, collectionType: 'locker' }, member.expiry_date, monthsCount).computedPeriodEnd ?? input.businessDate
      );
      await extendMemberLockerExpiryTx(manager, {
        libraryId,
        branchId: member.branch_id,
        lockerId: member.locker_id,
        memberId: member.id,
        businessDate: input.businessDate,
        fallbackPeriodEnd: billingMonthStart ? lockerFallbackEnd : lockerFallbackEnd,
        monthsCount,
        addMonthsIfActive: !isLockerCycle && !input.periodEnd && paidCompositeLocker,
      });
    }
    await settleOpenFinesFifoTx(manager, libraryId, member.branch_id, member.id, paymentId, lateFeeBig);
    if (input.promiseId) {
      await fulfillLinkedPromiseAndTrustTx(manager, libraryId, member.branch_id, member.id, input.promiseId, input.businessDate, collectedTotalBig);
    } else if (amountBig > 0n && !(input.promisedDate && nextDueBig > 0n)) {
      const openPromises = (await manager.query(
        `SELECT id::text AS id, COALESCE(promised_amount_minor, 0)::bigint::text AS promised_amount_minor
           FROM public.manager_payment_promises
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
            AND status::text IN ('PENDING', 'OVERDUE') AND deleted_at IS NULL
          ORDER BY expected_date ASC, created_at ASC, id ASC
          FOR UPDATE`,
        [libraryId, member.branch_id, member.id],
      )) as Array<{ id: string; promised_amount_minor?: string }>;
      let remainingCreditBig = amountBig + couponCreditBig;
      for (const ptp of openPromises) {
        const ptpAmtBig = BigInt(ptp.promised_amount_minor || '0');
        const shouldFulfill =
          nextDueBig === 0n
          || (ptpAmtBig > 0n && remainingCreditBig >= ptpAmtBig)
          || (ptpAmtBig === 0n && remainingCreditBig > 0n);
        if (!shouldFulfill) break;
        const effectiveCover = nextDueBig === 0n && ptpAmtBig > remainingCreditBig ? ptpAmtBig : remainingCreditBig;
        await fulfillLinkedPromiseAndTrustTx(manager, libraryId, member.branch_id, member.id, ptp.id, input.businessDate, effectiveCover);
        remainingCreditBig = remainingCreditBig > ptpAmtBig ? remainingCreditBig - ptpAmtBig : 0n;
      }
    }
    const createdPromiseId = input.promisedDate && nextDueBig > 0n
      ? await upsertPartialPaymentPromiseTx(manager, { libraryId, branchId: member.branch_id, memberId: member.id, remainingDueBig: nextDueBig, currency, expectedDate: input.promisedDate, receiptNumber })
      : null;
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET paid_amount_minor = paid_amount_minor + $4::bigint,
              discount_minor = discount_minor + $5::bigint,
              due_amount_minor = GREATEST(0, due_amount_minor - ($4::bigint + $5::bigint)),
              end_date = CASE WHEN $6::date IS NOT NULL AND (end_date IS NULL OR $6::date > end_date) THEN $6::date ELSE end_date END,
              status = CASE WHEN $7::boolean AND status::text = 'EXPIRED' THEN 'ACTIVE'::public.manager_member_subscriptions_status_enum ELSE status END,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid
          AND id = (
            SELECT id FROM public.manager_member_subscriptions
             WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
               AND status::text IN ('ACTIVE', 'EXPIRED') AND deleted_at IS NULL
             ORDER BY created_at DESC, id DESC LIMIT 1
          )`,
      [libraryId, member.branch_id, member.id, amountBig.toString(), couponCreditBig.toString(), extendedExpiry, isRenewalCycle && !isBlacklisted && memberStatusUpper !== 'BLOCKED'],
    );

    const remainingDueMinor = bigIntMinorToSafeNumber(nextDueBig, 'remainingDueMinor');
    const discountMinor = bigIntMinorToSafeNumber(couponCreditBig, 'discountMinor');
    const snapshot = {
      paymentId, receiptNumber, amountMinor: input.amountMinor, lateFeeMinor: input.lateFeeMinor,
      discountMinor, couponCode: coupon?.code ?? null, mode: input.mode, remainingDueMinor, feeStatus: nextFeeStatus,
      ...(input.billingMonth ? { billingMonth: input.billingMonth } : {}),
      ...(input.monthsToRenew ? { monthsToRenew: input.monthsToRenew } : {}),
      ...(input.compositeItems?.length ? { compositeItems: input.compositeItems } : {}),
    };
    await recordPaymentAuditAndOutbox(manager, {
      actor, libraryId, paymentId, memberId: member.id,
      detail: `Collected ${input.mode} fee receipt ${receiptNumber}`,
      oldValue: {
        dueFeeMinor: bigIntMinorToSafeNumber(prevDueBig, 'dueFeeMinor'),
        totalPaidMinor: bigIntMinorToSafeNumber(prevPaidBig, 'totalPaidMinor'),
      },
      newValue: snapshot,
      payload: { ...snapshot, branchId: member.branch_id, paymentDate: input.businessDate, currency },
    });
    return {
      paymentId, receiptNumber, memberId: member.id,
      amountMinor: bigIntMinorToSafeNumber(amountBig, 'amountMinor'),
      lateFeeMinor: bigIntMinorToSafeNumber(lateFeeBig, 'lateFeeMinor'),
      ...(coupon && !isFineOnly ? { discountMinor, couponCode: coupon.code } : {}),
      currency, mode: input.mode, paymentDate: input.businessDate, remainingDueMinor, feeStatus: nextFeeStatus,
      ...(createdPromiseId ? { promiseId: createdPromiseId } : {}),
    };
  }

  private async lockMember(manager: EntityManager, libraryId: string, memberId: string, actor: ManagerCollectFeeActorContext): Promise<ManagerCollectFeeLockedMemberRow> {
    const rows = (await manager.query(
      `SELECT id, branch_id, plan_id, shift_id, locker_id, expiry_date::text AS expiry_date, status::text AS status, phone,
              COALESCE(due_fee_minor, 0)::bigint::text AS due_fee_minor_text,
              COALESCE(total_paid_minor, 0)::bigint::text AS total_paid_minor_text, currency, revision
         FROM public.admin_members WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, memberId],
    )) as ManagerCollectFeeLockedMemberRow[];
    const member = rows[0];
    if (!member) throw new ManagerFinanceCollectFeeNotFoundException('Member not found');
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) throw new ManagerFinanceCollectFeeForbiddenException('Cross-branch access denied');
    let planName: string | null = null;
    let planPriceMinorText: string | null = null;
    let planDurationDays: number | null = null;
    let shiftName: string | null = null;
    if (member.plan_id) {
      const pRows = (await manager.query(
        `SELECT name, COALESCE(price_minor, 0)::bigint::text AS price_minor_text, COALESCE(duration_days, 30)::int AS duration_days
           FROM public.admin_membership_plans WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, member.plan_id],
      )) as Array<{ name: string; price_minor_text?: string | null; duration_days?: number | null }>;
      planName = pRows[0]?.name ?? null;
      planPriceMinorText = pRows[0]?.price_minor_text ?? null;
      planDurationDays = pRows[0]?.duration_days ?? null;
    }
    if (member.shift_id) {
      const sRows = (await manager.query(
        `SELECT name FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, member.branch_id, member.shift_id],
      )) as Array<{ name: string }>;
      shiftName = sRows[0]?.name ?? null;
    }
    return { ...member, plan_name: planName, plan_price_minor_text: planPriceMinorText, plan_duration_days: planDurationDays, shift_name: shiftName };
  }

  private async applyCouponIfPresent(
    manager: EntityManager,
    libraryId: string,
    member: ManagerCollectFeeLockedMemberRow,
    input: ManagerCollectFeeWriteInput,
    actor: ManagerCollectFeeActorContext,
  ): Promise<ManagerCollectFeeCouponValidationDomain | null> {
    if (!input.couponId && !input.couponCode) return null;
    let code = input.couponCode ?? '';
    if (!code && input.couponId) {
      const cRows = (await manager.query(
        `SELECT code FROM public.admin_coupons WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
        [libraryId, input.couponId],
      )) as Array<{ code: string }>;
      if (!cRows[0]) throw new ManagerFinanceCollectFeeNotFoundException('Selected coupon was not found');
      code = cRows[0].code;
    }
    const validated = await this.readRepo.validateCoupon(manager, libraryId, { code, memberId: member.id, branchId: member.branch_id, amountMinor: input.amountMinor, businessDate: input.businessDate }, actor, true);
    if (input.couponId && validated.couponId.toLowerCase() !== input.couponId.toLowerCase()) {
      throw new ManagerFinanceCollectFeeValidationException('Coupon ID does not match the provided coupon code');
    }
    if (validated.discountType === 'FLAT' && member.currency && validated.currency && validated.currency.toUpperCase() !== member.currency.toUpperCase()) {
      throw new ManagerFinanceCollectFeeValidationException(`Coupon currency (${validated.currency}) does not match member currency (${member.currency})`);
    }
    await manager.query(
      `UPDATE public.admin_coupons SET used_count = used_count + 1, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, validated.couponId],
    );
    return validated;
  }
}
