// RESPONSIBILITY: Transactional SQL write repository for manager fee collection, coupon consumption, and balance updates.
// FLOW: ManagerFinanceCollectFeeService -> ManagerFinanceCollectFeeRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerFinanceCollectFeeConflictException,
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
import {
  applyCollectFeeCouponTx,
  lockCollectFeeMemberTx,
  syncCollectFeePromisesTx,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-member.helper.js';
import { ManagerFinanceCollectFeeReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-read.repository.js';
import {
  isMemberPhoneBlacklistedTx,
  postPaymentRevenueJournalTx,
  settleOpenFinesFifoTx,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-settlement.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerCollectFeeReceiptDomain } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';
import type {
  ManagerCollectFeeActorContext,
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
    const member = await lockCollectFeeMemberTx(manager, libraryId, input.memberId, actor);
    const lockedDayRows = (await manager.query(
      `SELECT id FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
      [libraryId, member.branch_id, input.businessDate.slice(0, 10)],
    )) as Array<{ id: string }>;
    if (lockedDayRows.length > 0) {
      throw new ManagerFinanceCollectFeeConflictException('Cannot collect payment on a date whose daily settlement is already APPROVED.');
    }
    const isFineOnly = input.collectionType === 'fine';
    const coupon = isFineOnly ? null : await applyCollectFeeCouponTx(this.readRepo, manager, libraryId, member, input, actor);
    const paymentId = randomUUID();
    const receiptNumber = `RCP-${input.businessDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const currency = member.currency || 'INR';
    const amountBig = isFineOnly ? 0n : BigInt(input.amountMinor);
    const lateFeeBig = isFineOnly ? BigInt(input.lateFeeMinor) + BigInt(input.amountMinor) : BigInt(input.lateFeeMinor);
    const collectedTotalBig = amountBig + lateFeeBig;
    const prevDueBig = parseSafeMinorBigInt(member.due_fee_minor_text, 'due_fee_minor');
    const prevPaidBig = parseSafeMinorBigInt(member.total_paid_minor_text, 'total_paid_minor');
    const monthsCount = Math.max(1, Math.min(36, input.monthsToRenew ?? 1));
    let expectedCycleGrossBig = computeExpectedCycleGrossMinor(member.plan_price_minor_text, member.plan_duration_days, monthsCount);
    if (expectedCycleGrossBig === 0n && input.collectionType === 'monthly' && member.shift_id) {
      const shRows = (await manager.query(
        `SELECT COALESCE(monthly_price_minor, 0)::bigint::text AS price_minor_text
           FROM public.admin_shifts
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, member.branch_id, member.shift_id],
      )) as Array<{ price_minor_text?: string }>;
      expectedCycleGrossBig = BigInt(shRows[0]?.price_minor_text ?? '0') * BigInt(monthsCount);
    }
    const grossHintBig = prevDueBig > 0n ? prevDueBig : expectedCycleGrossBig;
    const rawCouponCreditBig = !isFineOnly && coupon ? computeCouponCreditMinor(coupon.discountType, coupon.discountValue, input.amountMinor, currency, grossHintBig) : 0n;
    const couponCreditBig = rawCouponCreditBig > prevDueBig ? prevDueBig : rawCouponCreditBig;
    const nonTuitionCompositeBig = computeNonFineNonTuitionCompositeMinor(input.compositeItems);
    const tuitionPaidBig = amountBig > nonTuitionCompositeBig ? amountBig - nonTuitionCompositeBig : 0n;
    assertMonthlyCycleCoverage({ collectionType: input.collectionType, coveredCycleBig: tuitionPaidBig + rawCouponCreditBig, expectedCycleGrossBig, monthsCount });

    const isPartial = input.collectionType === 'partial';
    const fallbackTarget = input.targetAmountMinor && input.targetAmountMinor > 0 ? BigInt(input.targetAmountMinor) : expectedCycleGrossBig;
    const targetBig = isPartial && prevDueBig === 0n && fallbackTarget > 0n ? fallbackTarget : prevDueBig;
    const effectiveDueCreditBig = isPartial && prevDueBig === 0n
      ? (rawCouponCreditBig > targetBig ? targetBig : rawCouponCreditBig)
      : couponCreditBig;
    const redeemedCouponId = !isFineOnly && coupon && effectiveDueCreditBig > 0n ? coupon.couponId : null;
    if (!isFineOnly && coupon && effectiveDueCreditBig <= 0n) {
      throw new ManagerFinanceCollectFeeValidationException('Coupon provides no applicable discount for this payment');
    }
    if (redeemedCouponId) {
      const cUpdRaw = await manager.query(
        `UPDATE public.admin_coupons SET used_count = used_count + 1, revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND (max_uses IS NULL OR max_uses <= 0 OR used_count < max_uses) AND deleted_at IS NULL
          RETURNING id::text AS id`,
        [libraryId, redeemedCouponId],
      );
      const cUpdRows = Array.isArray(cUpdRaw) && Array.isArray(cUpdRaw[0]) ? cUpdRaw[0] : cUpdRaw;
      if (!Array.isArray(cUpdRows) || cUpdRows.length === 0) {
        throw new ManagerFinanceCollectFeeConflictException('Selected coupon has reached its maximum usage limit');
      }
    }
    const nextDueBig = targetBig > amountBig + effectiveDueCreditBig ? targetBig - (amountBig + effectiveDueCreditBig) : 0n;
    const nextFeeStatus = nextDueBig === 0n ? 'PAID' : 'DUE';

    const isRenewalCycle = input.collectionType === 'monthly' && input.amountMinor > 0;
    const isLockerCycle = input.collectionType === 'locker' && input.amountMinor > 0;
    const { computedPeriodStart, computedPeriodEnd } = resolveCycleBounds(input, member.expiry_date, monthsCount);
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
        paymentId, libraryId, member.branch_id, receiptNumber, member.id, redeemedCouponId, input.businessDate,
        amountBig.toString(), lateFeeBig.toString(), currency, input.mode, input.txnId ?? null, input.receivedBy, enrichedRemark,
        member.plan_name ?? null, member.shift_name ?? null, computedPeriodStart, computedPeriodEnd,
        input.compositeItems?.length ? JSON.stringify(input.compositeItems) : null,
      ],
    );
    const arSettledBig = prevDueBig > 0n ? (amountBig > prevDueBig ? prevDueBig : amountBig) : 0n;
    await postPaymentRevenueJournalTx(manager, { libraryId, branchId: member.branch_id, paymentId, businessDate: input.businessDate, mode: input.mode, amountBig, receivableSettledBig: arSettledBig, lateFeeBig, currency }, randomUUID(), randomUUID);
    if (effectiveDueCreditBig > 0n) {
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $7::uuid, 'PAYMENT_DISCOUNT', $8::uuid, $9::date, $3::uuid, 'COUPON_DISCOUNT_EXPENSE', 'DEBIT', $4::bigint, $5),
                ($6::uuid, $2::uuid, $7::uuid, 'PAYMENT_DISCOUNT', $8::uuid, $9::date, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, randomUUID(), effectiveDueCreditBig.toString(), currency, randomUUID(), member.branch_id, paymentId, input.businessDate],
      );
    }

    const memberStatusUpper = String(member.status ?? '').toUpperCase();
    const shouldCheckBlacklist = (nextDueBig === 0n && prevDueBig > 0n && memberStatusUpper === 'SUSPENDED') || (isRenewalCycle && (memberStatusUpper === 'EXPIRED' || memberStatusUpper === 'SUSPENDED'));
    const isBlacklisted = shouldCheckBlacklist ? await isMemberPhoneBlacklistedTx(manager, libraryId, member.branch_id, member.phone) : false;
    const allowAutoReactivate = ((nextDueBig === 0n && prevDueBig > 0n) || (isRenewalCycle && memberStatusUpper !== 'BLOCKED')) && !isBlacklisted;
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
      await recordMemberAutoReinstatedAudit(manager, { actor, libraryId, branchId: member.branch_id, memberId: member.id, paymentId, receiptNumber, previousStatus: memberStatusUpper });
    }
    const lockerCompositeMinorBig = getPaidLockerCompositeAmountMinor(input.compositeItems);
    const paidCompositeLocker = lockerCompositeMinorBig > 0n && amountBig >= lockerCompositeMinorBig;
    if (member.locker_id && amountBig > 0n && (isLockerCycle || paidCompositeLocker)) {
      const lockerFallbackEnd = computedPeriodEnd ?? (input.periodEnd ?? resolveCycleBounds({ ...input, collectionType: 'locker' }, member.expiry_date, monthsCount).computedPeriodEnd ?? input.businessDate);
      await extendMemberLockerExpiryTx(manager, { libraryId, branchId: member.branch_id, lockerId: member.locker_id, memberId: member.id, businessDate: input.businessDate, fallbackPeriodEnd: lockerFallbackEnd, monthsCount, addMonthsIfActive: !isLockerCycle && !input.periodEnd && paidCompositeLocker });
    }
    await settleOpenFinesFifoTx(manager, libraryId, member.branch_id, member.id, paymentId, lateFeeBig, currency);
    const createdPromiseId = await syncCollectFeePromisesTx(manager, {
      libraryId, branchId: member.branch_id, memberId: member.id, businessDate: input.businessDate, receiptNumber, currency,
      promiseId: input.promiseId, promisedDate: input.promisedDate, amountBig, couponCreditBig, collectedTotalBig, nextDueBig,
    });
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET paid_amount_minor = paid_amount_minor + $4::bigint,
              discount_minor = discount_minor + $5::bigint,
              base_amount_minor = CASE WHEN $8::boolean THEN base_amount_minor + $9::bigint ELSE base_amount_minor END,
              total_amount_minor = CASE WHEN $8::boolean THEN total_amount_minor + $9::bigint ELSE total_amount_minor END,
              due_amount_minor = GREATEST(0, due_amount_minor + CASE WHEN $8::boolean THEN $9::bigint ELSE 0::bigint END - ($4::bigint + $5::bigint)),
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
      [libraryId, member.branch_id, member.id, amountBig.toString(), effectiveDueCreditBig.toString(), extendedExpiry, isRenewalCycle && !isBlacklisted && memberStatusUpper !== 'BLOCKED', isRenewalCycle, expectedCycleGrossBig.toString()],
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
      actor, libraryId, paymentId, memberId: member.id, detail: `Collected ${input.mode} fee receipt ${receiptNumber}`,
      oldValue: { dueFeeMinor: bigIntMinorToSafeNumber(prevDueBig, 'dueFeeMinor'), totalPaidMinor: bigIntMinorToSafeNumber(prevPaidBig, 'totalPaidMinor') },
      newValue: snapshot, payload: { ...snapshot, branchId: member.branch_id, paymentDate: input.businessDate, currency },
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
}
