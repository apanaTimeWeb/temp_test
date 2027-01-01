// RESPONSIBILITY: Transactional SQL write repository for member renewals, reminders, and seat-release delegation.
// FLOW: ManagerFinanceRenewalsService -> ManagerFinanceRenewalsRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { assertManualDiscountWithinPolicy } from '@/core/authorization/core-discount-policy.helper.js';
import { MANAGER_RENEWALS_EVENTS, MANAGER_RENEWALS_LIMITS } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import {
  ManagerFinanceRenewalsConflictException,
  ManagerFinanceRenewalsForbiddenException,
  ManagerFinanceRenewalsNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';
import {
  addUtcDaysToIsoDate,
  parseSafeRenewalMinor,
  renewalMinorToSafeNumber,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals.mapper.js';
import { recordRenewalAuditAndOutbox } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-audit.helper.js';
import { validateAndConsumeRenewalCouponTx } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-coupon.helper.js';
import { syncRenewalPromisesAndTrustTx } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-promise-sync.helper.js';
import { autoReleaseSeatsTx, releaseSingleSeatTx, resolveRenewalActorDisplayName } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-seat.helper.js';
import {
  assertCurrencyAndDiscount,
  assertRenewalPlanShiftEligibility,
  lockMemberForRenewalTx,
  resolveManualRenewalShiftPricingTx,
  resolvePlanForRenewalTx,
  settleRenewalFinesTx,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-write.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerFinanceRenewalReleaseSeatResultDomain,
  ManagerFinanceRenewalResultDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';
import type {
  ManagerRenewalsActorContext,
  ManagerRenewMemberWriteInput,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

const DEBIT_ACCOUNT_MAP: Readonly<Record<string, string>> = {
  UPI: 'UPI_CLEARING',
  CARD: 'CARD_SETTLEMENT',
  BANK: 'BANK_SETTLEMENT',
  BANK_TRANSFER: 'BANK_SETTLEMENT',
};

@Injectable()
export class ManagerFinanceRenewalsRepository {
  /** Renews member atomically with FOR UPDATE, BigInt fine/fee split, currency check, revision bump, audit, and outbox. */
  async renewMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    input: ManagerRenewMemberWriteInput,
    actor: ManagerRenewalsActorContext,
  ): Promise<ManagerFinanceRenewalResultDomain> {
    const member = await lockMemberForRenewalTx(manager, libraryId, memberId, actor, input.businessDate);
    const isManual = input.manualMode === true;
    const plan = isManual ? null : await resolvePlanForRenewalTx(manager, libraryId, input.planId ?? member.plan_id, member.branch_id);
    if (plan) assertRenewalPlanShiftEligibility(plan, member.shift_id);
    const baseStart = member.expiry_date && member.expiry_date > input.businessDate ? member.expiry_date : input.businessDate;
    const manualPricing = isManual
      ? await resolveManualRenewalShiftPricingTx(manager, libraryId, member.branch_id, member.shift_id, input.durationDays ?? 30, member.currency)
      : null;
    const durationDays = plan ? (plan.duration_days || 30) : (manualPricing?.durationDays ?? 30);
    const newExpiryDate = addUtcDaysToIsoDate(baseStart, durationDays);
    const planPriceBig = plan ? parseSafeRenewalMinor(plan.price_minor_text, 'price_minor') : (manualPricing?.basePriceBig ?? 0n);
    const resolvedPlanId = plan ? plan.id : null;
    const resolvedPlanCurrency = plan ? plan.currency : (manualPricing?.currency ?? member.currency);
    const priorDueBig = parseSafeRenewalMinor(member.due_fee_minor_text ?? '0', 'due_fee_minor');
    const requestedDiscountBig = BigInt(input.discountMinor);
    const paidBig = BigInt(input.amountPaidMinor);
    if (paidBig > 0n) {
      const lockedDayRows = (await manager.query(
        `SELECT id FROM public.admin_daily_settlements
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
            AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
        [libraryId, member.branch_id, input.businessDate.slice(0, 10)],
      )) as Array<{ id: string }>;
      if (lockedDayRows.length > 0) {
        throw new ManagerFinanceRenewalsConflictException('Daily settlement for this date is APPROVED and locked; renewal payments cannot be recorded.');
      }
    }
    const currency = assertCurrencyAndDiscount(member.currency, resolvedPlanCurrency, planPriceBig, requestedDiscountBig);
    const couponResult = await validateAndConsumeRenewalCouponTx(manager, {
      libraryId,
      branchId: member.branch_id,
      businessDate: input.businessDate,
      currency,
      grossBig: planPriceBig,
      requestedDiscountBig,
      couponCode: input.couponCode,
    });
    const discountBig = couponResult.discountBig;
    if (!couponResult.couponCode && discountBig > 0n) {
      const capRows = (await manager.query(
        `SELECT max_manual_discount_percent AS pct FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, member.branch_id],
      )) as Array<{ pct?: number | null }>;
      assertManualDiscountWithinPolicy({
        baseAmountMinor: planPriceBig,
        manualDiscountMinor: discountBig,
        actorRole: actor.actorRole,
        branchOverridePct: capRows[0]?.pct ?? null,
      });
    }
    const effectiveRemark = couponResult.couponCode
      ? `${input.remark} | Coupon:${couponResult.couponCode}`.slice(0, MANAGER_RENEWALS_LIMITS.REMARK_MAX)
      : input.remark;

    const paymentId = randomUUID();
    const subscriptionId = randomUUID();
    const fineTotalBig = input.fineIds?.length
      ? await settleRenewalFinesTx(manager, libraryId, member.branch_id, memberId, paymentId, input.fineIds, paidBig, member.currency)
      : 0n;
    const feePaymentBig = paidBig - fineTotalBig;
    const totalBig = planPriceBig - discountBig;
    const combinedPayableBig = priorDueBig + totalBig;
    const newTotalDueBig = combinedPayableBig > feePaymentBig ? combinedPayableBig - feePaymentBig : 0n;
    const cycleDueBig = totalBig > feePaymentBig ? totalBig - feePaymentBig : 0n;
    const receiptNumber = `RCP-REN-${input.businessDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const receivedBy = await resolveRenewalActorDisplayName(manager, libraryId, actor.actorId);

    await manager.query(
      `UPDATE public.admin_members
          SET plan_id = $3::uuid, status = 'ACTIVE'::public.admin_members_status_enum,
              fee_status = (CASE WHEN $6::bigint > 0 THEN 'DUE' ELSE 'PAID' END)::public.admin_members_fee_status_enum,
              expiry_date = $4::date,
              total_paid_minor = COALESCE(total_paid_minor, 0) + $5::bigint,
              due_fee_minor = $6::bigint,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $7::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, resolvedPlanId, newExpiryDate, paidBig.toString(), newTotalDueBig.toString(), memberId],
    );
    const priorDueReductionBig = priorDueBig > newTotalDueBig ? priorDueBig - newTotalDueBig : 0n;
    await syncRenewalPromisesAndTrustTx(
      manager,
      libraryId,
      member.branch_id,
      memberId,
      input.businessDate,
      priorDueReductionBig,
      newTotalDueBig,
    );
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET status = 'EXPIRED'::public.manager_member_subscriptions_status_enum, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status = 'ACTIVE'::public.manager_member_subscriptions_status_enum AND deleted_at IS NULL`,
      [libraryId, member.branch_id, memberId],
    );
    await manager.query(
      `INSERT INTO public.manager_member_subscriptions (
        id, library_id, branch_id, member_id, plan_id, shift_id, start_date, end_date,
        base_amount_minor, discount_minor, total_amount_minor, paid_amount_minor, due_amount_minor, currency, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, $8::date,
        $9::bigint, $10::bigint, $11::bigint, $12::bigint, $13::bigint, $14, 'ACTIVE'::public.manager_member_subscriptions_status_enum)`,
      [
        subscriptionId, libraryId, member.branch_id, memberId, resolvedPlanId, member.shift_id, baseStart, newExpiryDate,
        planPriceBig.toString(), discountBig.toString(), totalBig.toString(), feePaymentBig.toString(), cycleDueBig.toString(), currency,
      ],
    );
    let planName: string | null = isManual ? 'Manual / Custom' : null;
    if (resolvedPlanId) {
      const planNameRows = (await manager.query(
        `SELECT name FROM public.admin_membership_plans WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, resolvedPlanId],
      )) as Array<{ name?: string }>;
      planName = planNameRows[0]?.name ?? null;
    }
    let shiftName: string | null = null;
    if (member.shift_id) {
      const shiftRows = (await manager.query(
        `SELECT name FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, member.branch_id, member.shift_id],
      )) as Array<{ name?: string }>;
      shiftName = shiftRows[0]?.name ?? null;
    }
    await manager.query(
      `INSERT INTO public.admin_payments (
        id, library_id, branch_id, receipt_number, member_id, coupon_id, payment_date, amount_minor,
        late_fee_minor, currency, mode, received_by, status, remark,
        plan_name, shift_name, period_start, period_end
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $17::uuid, $6::date, $7::bigint, $12::bigint, $8,
        $9::public.admin_payments_mode_enum, $10, 'PAID'::public.admin_payments_status_enum, $11,
        $13, $14, $15::date, $16::date)`,
      [
        paymentId, libraryId, member.branch_id, receiptNumber, memberId, input.businessDate,
        feePaymentBig.toString(), currency, input.paymentMode, receivedBy, effectiveRemark, fineTotalBig.toString(),
        planName, shiftName, baseStart, newExpiryDate, couponResult.couponId,
      ],
    );
    if (paidBig > 0n) {
      const journalId = randomUUID();
      const debitAccount = DEBIT_ACCOUNT_MAP[String(input.paymentMode).toUpperCase()] ?? 'CASH_RECEIPTS';
      const arPart = priorDueReductionBig > 0n ? (priorDueReductionBig > feePaymentBig ? feePaymentBig : priorDueReductionBig) : 0n;
      const revPart = feePaymentBig - arPart;
      const lines: Array<{ account: string; dir: 'DEBIT' | 'CREDIT'; amount: bigint }> = [
        { account: debitAccount, dir: 'DEBIT', amount: paidBig },
      ];
      if (arPart > 0n) lines.push({ account: 'ACCOUNTS_RECEIVABLE', dir: 'CREDIT', amount: arPart });
      if (revPart > 0n) lines.push({ account: 'MEMBER_FEE_REVENUE', dir: 'CREDIT', amount: revPart });
      if (fineTotalBig > 0n) lines.push({ account: 'FINE_REVENUE', dir: 'CREDIT', amount: fineTotalBig });
      for (const line of lines) {
        await manager.query(
          `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $3::uuid, 'RENEWAL', $4::uuid, $5::date, $6::uuid, $7, $8, $9::bigint, $10)`,
          [randomUUID(), libraryId, member.branch_id, paymentId, input.businessDate, journalId, line.account, line.dir, line.amount.toString(), currency],
        );
      }
    }
    if (couponResult.couponId && discountBig > 0n) {
      const arPartCash = priorDueReductionBig > 0n ? (priorDueReductionBig > feePaymentBig ? feePaymentBig : priorDueReductionBig) : 0n;
      const arLeftAfterCash = priorDueReductionBig > arPartCash ? priorDueReductionBig - arPartCash : 0n;
      const arDiscPart = discountBig <= arLeftAfterCash ? discountBig : arLeftAfterCash;
      const revDiscPart = discountBig - arDiscPart;
      const discJournalId = randomUUID();
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $3::uuid, 'PAYMENT_DISCOUNT', $4::uuid, $5::date, $6::uuid, 'COUPON_DISCOUNT_EXPENSE', 'DEBIT', $7::bigint, $8)`,
        [randomUUID(), libraryId, member.branch_id, paymentId, input.businessDate, discJournalId, discountBig.toString(), currency],
      );
      if (arDiscPart > 0n) {
        await manager.query(
          `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $3::uuid, 'PAYMENT_DISCOUNT', $4::uuid, $5::date, $6::uuid, 'ACCOUNTS_RECEIVABLE', 'CREDIT', $7::bigint, $8)`,
          [randomUUID(), libraryId, member.branch_id, paymentId, input.businessDate, discJournalId, arDiscPart.toString(), currency],
        );
      }
      if (revDiscPart > 0n) {
        await manager.query(
          `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $3::uuid, 'PAYMENT_DISCOUNT', $4::uuid, $5::date, $6::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $7::bigint, $8)`,
          [randomUUID(), libraryId, member.branch_id, paymentId, input.businessDate, discJournalId, revDiscPart.toString(), currency],
        );
      }
    }

    const dueFeeMinor = renewalMinorToSafeNumber(newTotalDueBig, 'dueFeeMinor');
    await recordRenewalAuditAndOutbox(manager, {
      actor, libraryId, resourceType: 'admin_members', resourceId: memberId,
      operation: 'FINANCE_MEMBER_RENEWED', detail: `Renewed member via ${receiptNumber}`,
      oldValue: { expiryDate: member.expiry_date, planId: member.plan_id },
      newValue: { newExpiryDate, planId: resolvedPlanId, manualMode: isManual, durationDays, couponId: couponResult.couponId, couponCode: couponResult.couponCode, discountMinor: renewalMinorToSafeNumber(discountBig, 'discountMinor'), receiptNumber, amountPaidMinor: input.amountPaidMinor, fineSettledMinor: renewalMinorToSafeNumber(fineTotalBig, 'fineSettledMinor'), dueFeeMinor },
      outboxEvents: [
        { eventType: MANAGER_RENEWALS_EVENTS.SUBSCRIPTION_RENEWED, aggregateId: subscriptionId, payload: { memberId, branchId: member.branch_id, planId: resolvedPlanId, newExpiryDate } },
        { eventType: MANAGER_RENEWALS_EVENTS.PAYMENT_CREATED, aggregateId: paymentId, payload: { memberId, branchId: member.branch_id, receiptNumber, amountMinor: input.amountPaidMinor, fineMinor: renewalMinorToSafeNumber(fineTotalBig, 'fineMinor'), mode: input.paymentMode, currency } },
      ],
    });
    return { memberId, newExpiryDate, receiptNumber, amountPaidMinor: input.amountPaidMinor, dueFeeMinor, status: 'ACTIVE' };
  }

  /** Creates a branch-scoped renewal reminder notification with live PG enum cast and registered outbox event. */
  async sendReminder(manager: EntityManager, libraryId: string, memberId: string, actor: ManagerRenewalsActorContext): Promise<{ memberId: string; sent: boolean }> {
    const rows = (await manager.query(
      `SELECT id, branch_id, name, expiry_date::text FROM public.admin_members WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, memberId],
    )) as Array<{ id: string; branch_id: string; name: string; expiry_date: string | null }>;
    const member = rows[0];
    if (!member) throw new ManagerFinanceRenewalsNotFoundException('Member not found');
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) {
      throw new ManagerFinanceRenewalsForbiddenException('Cross-branch access denied');
    }
    const notifId = randomUUID();
    const title = `Renewal Reminder: ${member.name}`.slice(0, MANAGER_RENEWALS_LIMITS.NOTIF_TITLE_MAX);
    await manager.query(
      `INSERT INTO public.admin_notifications (id, library_id, branch_id, title, message, category, priority, is_read)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, 'RENEWAL', 'HIGH'::public.admin_notifications_priority_enum, false)`,
      [notifId, libraryId, member.branch_id, title, `Membership renewal reminder triggered (expiry: ${member.expiry_date ?? 'N/A'})`],
    );
    await recordRenewalAuditAndOutbox(manager, {
      actor, libraryId, resourceType: 'admin_notifications', resourceId: notifId,
      operation: 'FINANCE_RENEWAL_REMINDER', detail: `Renewal reminder queued for member ${memberId}`,
      oldValue: {}, newValue: { memberId, branchId: member.branch_id, expiryDate: member.expiry_date },
      outboxEvents: [{ eventType: MANAGER_RENEWALS_EVENTS.NOTIFICATION_CREATED, aggregateId: notifId, payload: { memberId, branchId: member.branch_id, category: 'RENEWAL' } }],
    });
    return { memberId, sent: true };
  }

  releaseSeat(manager: EntityManager, libraryId: string, memberId: string, actor: ManagerRenewalsActorContext, businessDate?: string): Promise<ManagerFinanceRenewalReleaseSeatResultDomain> {
    return releaseSingleSeatTx(manager, libraryId, memberId, actor, businessDate);
  }

  autoReleaseSeats(manager: EntityManager, libraryId: string, businessDate: string, actor: ManagerRenewalsActorContext): Promise<ManagerFinanceRenewalReleaseSeatResultDomain> {
    return autoReleaseSeatsTx(manager, libraryId, businessDate, actor);
  }
}
