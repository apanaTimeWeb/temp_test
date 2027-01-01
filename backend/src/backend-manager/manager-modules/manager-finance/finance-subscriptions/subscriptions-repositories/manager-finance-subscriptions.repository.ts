// RESPONSIBILITY: Transactional SQL writes for subscription cancel, renew, and upgrade with live PG enums & audit.
// FLOW: ManagerFinanceSubscriptionsService -> ManagerFinanceSubscriptionsRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_SUBSCRIPTIONS_EVENTS } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';
import {
  ManagerFinanceSubscriptionsConflictException,
  ManagerFinanceSubscriptionsForbiddenException,
  ManagerFinanceSubscriptionsNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-exceptions/manager-finance-subscriptions.exceptions.js';
import { addCalendarMonthsUtc, parseSafeSubMinor } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-mappers/manager-finance-subscriptions.mapper.js';
import {
  insertSubscriptionPayment,
  recordSubscriptionAuditAndOutbox,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-audit.helper.js';
import { resolveAuthorizedRenewalDiscountBig } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-discount.helper.js';
import { syncSubscriptionPromisesAndTrustTx } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-promise-sync.helper.js';
import { ManagerFinanceSubscriptionsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-read.repository.js';
import {
  assertSubscriptionCurrencyMatch,
  assertSubscriptionPlanShiftEligibility,
  computeExpectedRenewalGrossBig,
  computeServerShiftUpgradePayableBig,
  computeServerUpgradePayableBig,
  fetchCurrentShiftTx,
  lockMemberForSubscriptionTx,
  releaseMemberResourcesOnCancelTx,
  resolvePlanForSubscriptionTx,
  resolveSubscriptionActorDisplayName,
  resolveTargetShiftTx,
  type SubscriptionPlanRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-write.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceSubscriptionDomain } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-domain/manager-finance-subscriptions.domain.js';
import type {
  ManagerSubscriptionActorContext,
  ManagerSubscriptionCancelInput,
  ManagerSubscriptionLockedRow,
  ManagerSubscriptionRenewInput,
  ManagerSubscriptionUpgradeInput,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-types/manager-finance-subscriptions.types.js';

@Injectable()
export class ManagerFinanceSubscriptionsRepository {
  constructor(private readonly readRepo: ManagerFinanceSubscriptionsReadRepository) {}

  /** Cancels a subscription atomically, bumps revision, releases seat/locker/history if last active sub, and emits outbox. */
  async cancelSubscription(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerSubscriptionCancelInput,
    actor: ManagerSubscriptionActorContext,
  ): Promise<ManagerFinanceSubscriptionDomain> {
    const sub = await this.lockSubscription(manager, libraryId, id, actor);
    if (sub.status === 'CANCELLED') throw new ManagerFinanceSubscriptionsConflictException('Subscription is already CANCELLED');
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET status = 'CANCELLED'::public.manager_member_subscriptions_status_enum,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, sub.branch_id, id],
    );
    const released = await releaseMemberResourcesOnCancelTx(manager, libraryId, sub.branch_id, sub.member_id, id, input.businessDate);
    await recordSubscriptionAuditAndOutbox(manager, {
      actor, libraryId, resourceId: id, operation: 'FINANCE_SUBSCRIPTION_CANCELLED',
      detail: `Subscription cancelled: ${input.reason}`,
      oldValue: { status: sub.status },
      newValue: { status: 'CANCELLED', reason: input.reason, ...released },
      outboxEvents: [{ eventType: MANAGER_SUBSCRIPTIONS_EVENTS.CANCELLED, aggregateId: id, payload: { memberId: sub.member_id, branchId: sub.branch_id, reason: input.reason, ...released } }],
    });
    return this.readRepo.getSubscriptionById(manager, libraryId, id, actor);
  }

  /** Renews atomically with member FOR UPDATE, blacklist check, server plan price, prior due preservation, and revision+1. */
  async renewSubscription(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerSubscriptionRenewInput,
    actor: ManagerSubscriptionActorContext,
  ): Promise<ManagerFinanceSubscriptionDomain> {
    const sub = await this.lockSubscription(manager, libraryId, id, actor);
    if (sub.status === 'CANCELLED') throw new ManagerFinanceSubscriptionsConflictException('Cannot renew a CANCELLED subscription');
    const member = await lockMemberForSubscriptionTx(manager, libraryId, sub.branch_id, sub.member_id, input.businessDate);
    let plan: SubscriptionPlanRow;
    if (sub.plan_id) {
      plan = await resolvePlanForSubscriptionTx(manager, libraryId, sub.branch_id, sub.plan_id);
      assertSubscriptionPlanShiftEligibility(plan, sub.shift_id);
    } else {
      const currentShift = await fetchCurrentShiftTx(manager, libraryId, sub.branch_id, sub.shift_id);
      const shiftMonthly = currentShift?.monthly_price_minor_text ?? '0';
      plan = {
        id: 'MANUAL',
        name: 'Manual / Custom',
        price_minor_text: shiftMonthly,
        duration_days: 30,
        currency: currentShift?.currency || member.currency || 'INR',
        status: 'ACTIVE',
        branch_applicability: 'ALL',
      };
    }
    const currency = assertSubscriptionCurrencyMatch(member.currency, plan.currency);
    const grossBig = computeExpectedRenewalGrossBig(plan, input.months);
    const { discountBig, couponId: appliedCouponId, couponCode: appliedCouponCode } = await resolveAuthorizedRenewalDiscountBig(manager, {
      libraryId,
      branchId: sub.branch_id,
      businessDate: input.businessDate,
      currency,
      grossBig,
      requestedDiscountBig: BigInt(input.discountMinor),
      couponCode: input.couponCode,
    });
    const expectedNetBig = grossBig - discountBig;
    const paidBig = BigInt(input.amountPaidMinor);
    if (paidBig > 0n) {
      const lockedDayRows = (await manager.query(
        `SELECT id FROM public.admin_daily_settlements
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
            AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
        [libraryId, sub.branch_id, input.businessDate.slice(0, 10)],
      )) as Array<{ id: string }>;
      if (lockedDayRows.length > 0) {
        throw new ManagerFinanceSubscriptionsConflictException('Daily settlement for this date is APPROVED and locked; subscription payments cannot be recorded.');
      }
    }
    const priorMemberDueBig = parseSafeSubMinor(member.due_fee_minor_text, 'due_fee_minor');
    const cycleDueBig = expectedNetBig > paidBig ? expectedNetBig - paidBig : 0n;
    const nextMemberDueBig = priorMemberDueBig + expectedNetBig > paidBig ? priorMemberDueBig + expectedNetBig - paidBig : 0n;
    const priorDueReductionBig = priorMemberDueBig > nextMemberDueBig ? priorMemberDueBig - nextMemberDueBig : 0n;
    const newStart = sub.end_date > input.businessDate ? sub.end_date : input.businessDate;
    const newEnd = addCalendarMonthsUtc(newStart, input.months);

    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET start_date = $3::date, end_date = $4::date,
              base_amount_minor = $5::bigint, discount_minor = $6::bigint,
              total_amount_minor = $7::bigint, paid_amount_minor = $8::bigint, due_amount_minor = $9::bigint,
              status = 'ACTIVE'::public.manager_member_subscriptions_status_enum,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $10::uuid AND deleted_at IS NULL`,
      [libraryId, sub.branch_id, newStart, newEnd, grossBig.toString(), discountBig.toString(), expectedNetBig.toString(), paidBig.toString(), cycleDueBig.toString(), id],
    );
    await manager.query(
      `UPDATE public.admin_members
          SET status = 'ACTIVE'::public.admin_members_status_enum,
              fee_status = (CASE WHEN $5::bigint > 0 THEN 'DUE' ELSE 'PAID' END)::public.admin_members_fee_status_enum,
              expiry_date = $3::date, total_paid_minor = COALESCE(total_paid_minor, 0) + $4::bigint,
              due_fee_minor = $5::bigint, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, sub.branch_id, newEnd, paidBig.toString(), nextMemberDueBig.toString(), sub.member_id],
    );
    await syncSubscriptionPromisesAndTrustTx(
      manager,
      libraryId,
      sub.branch_id,
      sub.member_id,
      input.businessDate,
      priorDueReductionBig,
      nextMemberDueBig,
    );
    const receivedBy = await resolveSubscriptionActorDisplayName(manager, libraryId, actor.actorId);
    const { paymentId, receiptNumber } = await insertSubscriptionPayment(manager, {
      libraryId, branchId: sub.branch_id, memberId: sub.member_id, couponId: appliedCouponId, prefix: 'RCP-SUB',
      businessDate: input.businessDate, amountMinorText: paidBig.toString(), currency,
      mode: input.paymentMode, referenceNo: input.referenceNo, receivedBy,
      remark: appliedCouponCode
        ? `Subscription renewed (${input.months} month(s)) | Coupon:${appliedCouponCode}`
        : `Subscription renewed (${input.months} month(s))`,
      planName: plan.name, periodStart: newStart, periodEnd: newEnd,
      receivableSettledMinor: priorDueReductionBig, discountMinor: discountBig,
    });
    await recordSubscriptionAuditAndOutbox(manager, {
      actor, libraryId, resourceId: id, operation: 'FINANCE_SUBSCRIPTION_RENEWED',
      detail: `Subscription renewed ${input.months}m (${receiptNumber})`,
      oldValue: { status: sub.status, endDate: sub.end_date, priorDueMinor: Number(priorMemberDueBig) },
      newValue: { status: 'ACTIVE', startDate: newStart, endDate: newEnd, amountPaidMinor: input.amountPaidMinor, dueFeeMinor: Number(nextMemberDueBig), receiptNumber },
      outboxEvents: [
        { eventType: MANAGER_SUBSCRIPTIONS_EVENTS.RENEWED, aggregateId: id, payload: { memberId: sub.member_id, branchId: sub.branch_id, months: input.months, endDate: newEnd } },
        { eventType: MANAGER_SUBSCRIPTIONS_EVENTS.PAYMENT_CREATED, aggregateId: paymentId, payload: { memberId: sub.member_id, branchId: sub.branch_id, amountMinor: input.amountPaidMinor, mode: input.paymentMode, receiptNumber, currency } },
      ],
    });
    return this.readRepo.getSubscriptionById(manager, libraryId, id, actor);
  }

  /** Upgrades plan/shift strictly via UUID or exact active branch-scoped lookup (404 on missing, zero wildcard/fallback). */
  async upgradeSubscription(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerSubscriptionUpgradeInput,
    actor: ManagerSubscriptionActorContext,
  ): Promise<ManagerFinanceSubscriptionDomain> {
    const sub = await this.lockSubscription(manager, libraryId, id, actor);
    if (sub.status === 'CANCELLED') throw new ManagerFinanceSubscriptionsConflictException('Cannot upgrade a CANCELLED subscription');
    const member = await lockMemberForSubscriptionTx(manager, libraryId, sub.branch_id, sub.member_id, input.businessDate);
    const shift = await resolveTargetShiftTx(manager, libraryId, sub.branch_id, input.targetShiftId, input.newShiftName);
    const plan = await resolvePlanForSubscriptionTx(manager, libraryId, sub.branch_id, input.targetPlanId ?? null, input.newPlanName);
    assertSubscriptionPlanShiftEligibility(plan, shift.id);
    const currency = assertSubscriptionCurrencyMatch(member.currency, plan.currency);
    let payableBig: bigint;
    if (sub.plan_id && sub.plan_id !== plan.id) {
      payableBig = computeServerUpgradePayableBig(
        await resolvePlanForSubscriptionTx(manager, libraryId, sub.branch_id, sub.plan_id, undefined, { allowInactive: true }),
        plan,
        input.businessDate,
        sub.end_date,
      );
    } else if (sub.plan_id === plan.id) {
      const currentShift = await fetchCurrentShiftTx(manager, libraryId, sub.branch_id, sub.shift_id);
      payableBig = computeServerShiftUpgradePayableBig(currentShift, shift, plan, input.businessDate, sub.end_date);
    } else {
      payableBig = computeServerUpgradePayableBig(
        { ...plan, price_minor_text: '0' },
        plan,
        input.businessDate,
        sub.end_date,
      );
    }

    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET plan_id = $3::uuid, shift_id = $4::uuid,
              total_amount_minor = total_amount_minor + $5::bigint, paid_amount_minor = paid_amount_minor + $5::bigint,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, sub.branch_id, plan.id, shift.id, payableBig.toString(), id],
    );
    await manager.query(
      `UPDATE public.admin_members
          SET plan_id = $3::uuid, shift_id = $4::uuid,
              total_paid_minor = COALESCE(total_paid_minor, 0) + $5::bigint, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, sub.branch_id, plan.id, shift.id, payableBig.toString(), sub.member_id],
    );
    const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [
      { eventType: MANAGER_SUBSCRIPTIONS_EVENTS.UPDATED, aggregateId: id, payload: { memberId: sub.member_id, branchId: sub.branch_id, newPlanId: plan.id, newPlanName: plan.name, newShiftId: shift.id, newShiftName: shift.name, netPayableMinor: Number(payableBig) } },
    ];
    if (payableBig > 0n) {
      const lockedUpgradeDay = (await manager.query(
        `SELECT id FROM public.admin_daily_settlements
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
            AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
        [libraryId, sub.branch_id, input.businessDate.slice(0, 10)],
      )) as Array<{ id: string }>;
      if (lockedUpgradeDay.length > 0) {
        throw new ManagerFinanceSubscriptionsConflictException('Daily settlement for this date is APPROVED and locked; upgrade payments cannot be recorded.');
      }
      const receivedBy = await resolveSubscriptionActorDisplayName(manager, libraryId, actor.actorId);
      const { paymentId, receiptNumber } = await insertSubscriptionPayment(manager, {
        libraryId, branchId: sub.branch_id, memberId: sub.member_id, prefix: 'RCP-UPG',
        businessDate: input.businessDate, amountMinorText: payableBig.toString(), currency,
        mode: input.paymentMode, referenceNo: null, receivedBy,
        remark: `Pro-rata upgrade to ${plan.name} (${shift.name})`,
        planName: plan.name, shiftName: shift.name, periodStart: input.businessDate, periodEnd: sub.end_date,
      });
      outboxEvents.push({ eventType: MANAGER_SUBSCRIPTIONS_EVENTS.PAYMENT_CREATED, aggregateId: paymentId, payload: { memberId: sub.member_id, branchId: sub.branch_id, amountMinor: Number(payableBig), mode: input.paymentMode, receiptNumber, currency } });
    }
    await recordSubscriptionAuditAndOutbox(manager, {
      actor, libraryId, resourceId: id, operation: 'FINANCE_SUBSCRIPTION_UPGRADED',
      detail: `Subscription upgraded to ${plan.name} (${shift.name})`.slice(0, 255),
      oldValue: { planId: sub.plan_id, shiftId: sub.shift_id },
      newValue: { planId: plan.id, shiftId: shift.id, netPayableMinor: Number(payableBig) },
      outboxEvents,
    });
    return this.readRepo.getSubscriptionById(manager, libraryId, id, actor);
  }

  private async lockSubscription(manager: EntityManager, libraryId: string, id: string, actor: ManagerSubscriptionActorContext): Promise<ManagerSubscriptionLockedRow> {
    const rows = (await manager.query(
      `SELECT id, branch_id, member_id, plan_id, shift_id, end_date::text AS end_date, currency, status::text AS status
         FROM public.manager_member_subscriptions
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, id],
    )) as ManagerSubscriptionLockedRow[];
    const sub = rows[0];
    if (!sub) throw new ManagerFinanceSubscriptionsNotFoundException('Subscription not found');
    if (actor.actorBranchId && sub.branch_id !== actor.actorBranchId) throw new ManagerFinanceSubscriptionsForbiddenException('Cross-branch access denied');
    return sub;
  }
}
