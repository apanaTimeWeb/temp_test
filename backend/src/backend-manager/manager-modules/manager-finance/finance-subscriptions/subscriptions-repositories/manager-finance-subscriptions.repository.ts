// RESPONSIBILITY: Transactional SQL writes for subscription cancel, renew, and upgrade with live PG enums & audit.
// FLOW: ManagerFinanceSubscriptionsService -> ManagerFinanceSubscriptionsRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_SUBSCRIPTIONS_EVENTS } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';
import {
  ManagerFinanceSubscriptionsConflictException,
  ManagerFinanceSubscriptionsForbiddenException,
  ManagerFinanceSubscriptionsNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-exceptions/manager-finance-subscriptions.exceptions.js';
import { addCalendarMonthsUtc } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-mappers/manager-finance-subscriptions.mapper.js';
import {
  insertSubscriptionPayment,
  recordSubscriptionAuditAndOutbox,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-audit.helper.js';
import { ManagerFinanceSubscriptionsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-read.repository.js';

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

  /** Cancels a subscription atomically with conflict check, reason audit, and registered event. */
  async cancelSubscription(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerSubscriptionCancelInput,
    actor: ManagerSubscriptionActorContext,
  ): Promise<ManagerFinanceSubscriptionDomain> {
    const sub = await this.lockSubscription(manager, libraryId, id, actor);
    if (sub.status === 'CANCELLED') {
      throw new ManagerFinanceSubscriptionsConflictException('Subscription is already CANCELLED');
    }
    // Live PG manager_member_subscriptions has no revision column (see ADR-001).
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET status = 'CANCELLED'::public.manager_member_subscriptions_status_enum, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, sub.branch_id, id],
    );
    await recordSubscriptionAuditAndOutbox(manager, {
      actor, libraryId, resourceId: id, operation: 'FINANCE_SUBSCRIPTION_CANCELLED',
      detail: `Subscription cancelled: ${input.reason}`,
      oldValue: { status: sub.status }, newValue: { status: 'CANCELLED', reason: input.reason },
      outboxEvents: [{ eventType: MANAGER_SUBSCRIPTIONS_EVENTS.CANCELLED, aggregateId: id, payload: { memberId: sub.member_id, branchId: sub.branch_id, reason: input.reason } }],
    });
    return this.readRepo.getSubscriptionById(manager, libraryId, id, actor);
  }

  /** Renews a subscription atomically with BigInt math, safe UTC months, member revision+1, and payment receipt. */
  async renewSubscription(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerSubscriptionRenewInput,
    actor: ManagerSubscriptionActorContext,
  ): Promise<ManagerFinanceSubscriptionDomain> {
    const sub = await this.lockSubscription(manager, libraryId, id, actor);
    if (sub.status === 'CANCELLED') {
      throw new ManagerFinanceSubscriptionsConflictException('Cannot renew a CANCELLED subscription');
    }
    const newStart = sub.end_date > input.businessDate ? sub.end_date : input.businessDate;
    const newEnd = addCalendarMonthsUtc(newStart, input.months);
    const discountBig = BigInt(input.discountMinor);
    const totalBig = BigInt(input.amountPaidMinor);
    const baseBig = totalBig + discountBig;
    const currency = sub.currency || 'INR';

    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET start_date = $3::date, end_date = $4::date,
              base_amount_minor = $5::bigint, discount_minor = $6::bigint,
              total_amount_minor = $7::bigint, paid_amount_minor = $7::bigint, due_amount_minor = 0,
              status = 'ACTIVE'::public.manager_member_subscriptions_status_enum, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $8::uuid AND deleted_at IS NULL`,
      [libraryId, sub.branch_id, newStart, newEnd, baseBig.toString(), discountBig.toString(), totalBig.toString(), id],
    );
    await manager.query(
      `UPDATE public.admin_members
          SET status = 'ACTIVE'::public.admin_members_status_enum, fee_status = 'PAID'::public.admin_members_fee_status_enum,
              expiry_date = $3::date, total_paid_minor = COALESCE(total_paid_minor, 0) + $4::bigint,
              due_fee_minor = 0, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $5::uuid AND deleted_at IS NULL`,
      [libraryId, sub.branch_id, newEnd, totalBig.toString(), sub.member_id],
    );
    const { paymentId, receiptNumber } = await insertSubscriptionPayment(manager, {
      libraryId, branchId: sub.branch_id, memberId: sub.member_id, prefix: 'RCP-SUB',
      businessDate: input.businessDate, amountMinorText: totalBig.toString(), currency,
      mode: input.paymentMode, referenceNo: input.referenceNo, receivedBy: actor.actorId?.trim() || 'Manager',
      remark: `Subscription renewed (${input.months} month(s))`,
    });
    await recordSubscriptionAuditAndOutbox(manager, {
      actor, libraryId, resourceId: id, operation: 'FINANCE_SUBSCRIPTION_RENEWED',
      detail: `Subscription renewed ${input.months}m (${receiptNumber})`,
      oldValue: { status: sub.status, endDate: sub.end_date },
      newValue: { status: 'ACTIVE', startDate: newStart, endDate: newEnd, amountPaidMinor: input.amountPaidMinor, receiptNumber },
      outboxEvents: [
        { eventType: MANAGER_SUBSCRIPTIONS_EVENTS.RENEWED, aggregateId: id, payload: { memberId: sub.member_id, branchId: sub.branch_id, months: input.months, endDate: newEnd } },
        { eventType: MANAGER_SUBSCRIPTIONS_EVENTS.PAYMENT_CREATED, aggregateId: paymentId, payload: { memberId: sub.member_id, branchId: sub.branch_id, amountMinor: input.amountPaidMinor, mode: input.paymentMode, receiptNumber, currency } },
      ],
    });
    return this.readRepo.getSubscriptionById(manager, libraryId, id, actor);
  }

  /** Upgrades plan/shift atomically with branch-scoped shift lookup, member revision+1, and optional payment. */
  async upgradeSubscription(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerSubscriptionUpgradeInput,
    actor: ManagerSubscriptionActorContext,
  ): Promise<ManagerFinanceSubscriptionDomain> {
    const sub = await this.lockSubscription(manager, libraryId, id, actor);
    if (sub.status === 'CANCELLED') {
      throw new ManagerFinanceSubscriptionsConflictException('Cannot upgrade a CANCELLED subscription');
    }
    const shiftRows = (await manager.query(
      `SELECT id FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND name ILIKE $3 LIMIT 1`,
      [libraryId, sub.branch_id, `%${input.newShiftName}%`],
    )) as Array<{ id: string }>;
    const planRows = (await manager.query(
      `SELECT id FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND name ILIKE $2 LIMIT 1`,
      [libraryId, `%${input.newPlanName}%`],
    )) as Array<{ id: string }>;
    const resolvedShiftId = shiftRows[0]?.id ?? sub.shift_id;
    const resolvedPlanId = planRows[0]?.id ?? sub.plan_id;
    const payableBig = BigInt(input.netPayableMinor);
    const currency = sub.currency || 'INR';

    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET plan_id = COALESCE($3::uuid, plan_id), shift_id = COALESCE($4::uuid, shift_id),
              total_amount_minor = total_amount_minor + $5::bigint, paid_amount_minor = paid_amount_minor + $5::bigint,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, sub.branch_id, resolvedPlanId, resolvedShiftId, payableBig.toString(), id],
    );
    await manager.query(
      `UPDATE public.admin_members
          SET plan_id = COALESCE($3::uuid, plan_id), shift_id = COALESCE($4::uuid, shift_id),
              total_paid_minor = COALESCE(total_paid_minor, 0) + $5::bigint, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, sub.branch_id, resolvedPlanId, resolvedShiftId, payableBig.toString(), sub.member_id],
    );
    const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [
      { eventType: MANAGER_SUBSCRIPTIONS_EVENTS.UPDATED, aggregateId: id, payload: { memberId: sub.member_id, branchId: sub.branch_id, newPlanName: input.newPlanName, newShiftName: input.newShiftName, netPayableMinor: input.netPayableMinor } },
    ];
    if (payableBig > 0n) {
      const { paymentId, receiptNumber } = await insertSubscriptionPayment(manager, {
        libraryId, branchId: sub.branch_id, memberId: sub.member_id, prefix: 'RCP-UPG',
        businessDate: input.businessDate, amountMinorText: payableBig.toString(), currency,
        mode: input.paymentMode, referenceNo: null, receivedBy: actor.actorId?.trim() || 'Manager',
        remark: `Pro-rata upgrade to ${input.newPlanName} (${input.newShiftName})`,
      });
      outboxEvents.push({ eventType: MANAGER_SUBSCRIPTIONS_EVENTS.PAYMENT_CREATED, aggregateId: paymentId, payload: { memberId: sub.member_id, branchId: sub.branch_id, amountMinor: input.netPayableMinor, mode: input.paymentMode, receiptNumber, currency } });
    }
    await recordSubscriptionAuditAndOutbox(manager, {
      actor, libraryId, resourceId: id, operation: 'FINANCE_SUBSCRIPTION_UPGRADED',
      detail: `Subscription upgraded to ${input.newPlanName} (${input.newShiftName})`.slice(0, 255),
      oldValue: { planId: sub.plan_id, shiftId: sub.shift_id },
      newValue: { planId: resolvedPlanId, shiftId: resolvedShiftId, netPayableMinor: input.netPayableMinor },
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
