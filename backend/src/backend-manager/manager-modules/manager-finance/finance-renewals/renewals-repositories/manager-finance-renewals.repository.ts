// RESPONSIBILITY: Transactional SQL write repository for member renewals, reminders, and seat-release delegation.
// FLOW: ManagerFinanceRenewalsService -> ManagerFinanceRenewalsRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { MANAGER_RENEWALS_EVENTS, MANAGER_RENEWALS_LIMITS } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import { ManagerFinanceRenewalsConflictException, ManagerFinanceRenewalsForbiddenException, ManagerFinanceRenewalsNotFoundException } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';
import { addUtcDaysToIsoDate, parseSafeRenewalMinor, renewalMinorToSafeNumber } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals.mapper.js';
import { recordRenewalAuditAndOutbox } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-audit.helper.js';
import { autoReleaseSeatsTx, releaseSingleSeatTx } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-seat.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerFinanceRenewalReleaseSeatResultDomain,
  ManagerFinanceRenewalResultDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';
import type {
  ManagerRenewalsActorContext,
  ManagerRenewMemberWriteInput,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

@Injectable()
export class ManagerFinanceRenewalsRepository {
  /** Renews member atomically with FOR UPDATE, BigInt math, live PG enum casts, revision bump, audit, and outbox. */
  async renewMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    input: ManagerRenewMemberWriteInput,
    actor: ManagerRenewalsActorContext,
  ): Promise<ManagerFinanceRenewalResultDomain> {
    const member = await this.lockMember(manager, libraryId, memberId, actor, input.businessDate);
    const plan = await this.resolvePlan(manager, libraryId, input.planId ?? member.plan_id);
    const baseStart = member.expiry_date && member.expiry_date > input.businessDate ? member.expiry_date : input.businessDate;
    const newExpiryDate = addUtcDaysToIsoDate(baseStart, plan.duration_days || 30);
    const planPriceBig = parseSafeRenewalMinor(plan.price_minor_text, 'price_minor');
    const discountBig = BigInt(input.discountMinor);
    const paidBig = BigInt(input.amountPaidMinor);
    const totalBig = planPriceBig > discountBig ? planPriceBig - discountBig : 0n;
    const dueBig = totalBig > paidBig ? totalBig - paidBig : 0n;
    const currency = plan.currency || member.currency || 'INR';
    const receiptNumber = `RCP-REN-${input.businessDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const paymentId = randomUUID();
    const subscriptionId = randomUUID();
    const receivedBy = actor.actorId?.trim() || 'Manager';

    await manager.query(
      `UPDATE public.admin_members
          SET plan_id = $3::uuid, status = 'ACTIVE'::public.admin_members_status_enum,
              fee_status = (CASE WHEN COALESCE(due_fee_minor, 0) + $6::bigint > 0 THEN 'DUE' ELSE 'PAID' END)::public.admin_members_fee_status_enum,
              expiry_date = $4::date,
              total_paid_minor = COALESCE(total_paid_minor, 0) + $5::bigint,
              due_fee_minor = COALESCE(due_fee_minor, 0) + $6::bigint,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $7::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, plan.id, newExpiryDate, paidBig.toString(), dueBig.toString(), memberId],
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
        subscriptionId, libraryId, member.branch_id, memberId, plan.id, member.shift_id, baseStart, newExpiryDate,
        planPriceBig.toString(), discountBig.toString(), totalBig.toString(), paidBig.toString(), dueBig.toString(), currency,
      ],
    );
    await manager.query(
      `INSERT INTO public.admin_payments (
        id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
        late_fee_minor, currency, mode, received_by, status, remark
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint, 0, $8,
        $9::public.admin_payments_mode_enum, $10, 'PAID'::public.admin_payments_status_enum, $11)`,
      [paymentId, libraryId, member.branch_id, receiptNumber, memberId, input.businessDate, paidBig.toString(), currency, input.paymentMode, receivedBy, input.remark],
    );
    if (paidBig > 0n) {
      await manager.query(
        `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $8::uuid, 'RENEWAL', $9::uuid, $10::date, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
                ($7::uuid, $2::uuid, $8::uuid, 'RENEWAL', $9::uuid, $10::date, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $5::bigint, $6)`,
        [randomUUID(), libraryId, randomUUID(), ({ UPI: 'UPI_CLEARING', CARD: 'CARD_SETTLEMENT', BANK: 'BANK_SETTLEMENT', BANK_TRANSFER: 'BANK_SETTLEMENT' } as Record<string, string>)[String(input.paymentMode).toUpperCase()] ?? 'CASH_RECEIPTS', paidBig.toString(), currency, randomUUID(), member.branch_id, paymentId, input.businessDate],
      );
    }
    if (input.fineIds && input.fineIds.length > 0) {
      await manager.query(
        `UPDATE public.manager_fines
            SET status = 'PAID'::public.manager_fines_status_enum,
                payment_id = $4::uuid,
                paid_at = NOW(),
                updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
            AND id = ANY($5::uuid[])
            AND status::text IN ('PENDING', 'PARTIAL', 'OVERDUE') AND deleted_at IS NULL`,
        [libraryId, member.branch_id, memberId, paymentId, input.fineIds],
      );
    }

    const dueFeeMinor = renewalMinorToSafeNumber(dueBig, 'dueFeeMinor');
    await recordRenewalAuditAndOutbox(manager, {
      actor, libraryId, resourceType: 'admin_members', resourceId: memberId,
      operation: 'FINANCE_MEMBER_RENEWED', detail: `Renewed member via ${receiptNumber}`,
      oldValue: { expiryDate: member.expiry_date, planId: member.plan_id },
      newValue: { newExpiryDate, planId: plan.id, receiptNumber, amountPaidMinor: input.amountPaidMinor, dueFeeMinor },
      outboxEvents: [
        { eventType: MANAGER_RENEWALS_EVENTS.SUBSCRIPTION_RENEWED, aggregateId: subscriptionId, payload: { memberId, branchId: member.branch_id, planId: plan.id, newExpiryDate } },
        { eventType: MANAGER_RENEWALS_EVENTS.PAYMENT_CREATED, aggregateId: paymentId, payload: { memberId, branchId: member.branch_id, receiptNumber, amountMinor: input.amountPaidMinor, mode: input.paymentMode, currency } },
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

  /** Releases one overdue member seat via seat helper. */
  releaseSeat(manager: EntityManager, libraryId: string, memberId: string, actor: ManagerRenewalsActorContext): Promise<ManagerFinanceRenewalReleaseSeatResultDomain> {
    return releaseSingleSeatTx(manager, libraryId, memberId, actor);
  }

  /** Auto-releases seats overdue past grace period via seat helper. */
  autoReleaseSeats(manager: EntityManager, libraryId: string, businessDate: string, actor: ManagerRenewalsActorContext): Promise<ManagerFinanceRenewalReleaseSeatResultDomain> {
    return autoReleaseSeatsTx(manager, libraryId, businessDate, actor);
  }

  private async lockMember(manager: EntityManager, libraryId: string, memberId: string, actor: ManagerRenewalsActorContext, businessDate: string) {
    const rows = (await manager.query(
      `SELECT id, branch_id, shift_id, plan_id, seat_id, status::text AS status, expiry_date::text, currency, phone FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, memberId],
    )) as Array<{ id: string; branch_id: string; shift_id: string | null; plan_id: string | null; seat_id: string | null; status?: string; expiry_date: string | null; currency: string; phone?: string | null }>;
    const member = rows[0];
    if (!member) throw new ManagerFinanceRenewalsNotFoundException('Member not found');
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) throw new ManagerFinanceRenewalsForbiddenException('Cross-branch access denied');
    if ((member.status ?? '').toUpperCase() === 'BLOCKED') throw new ManagerFinanceRenewalsConflictException('Blacklisted/blocked member cannot be renewed');
    const digits = (member.phone ?? '').replace(/\D/g, '').slice(-10);
    const blRows = (await manager.query(
      `SELECT id::text AS id FROM public.admin_blacklist_entries bl WHERE bl.library_id = $1::uuid AND bl.status::text = 'BLACKLISTED' AND bl.deleted_at IS NULL
        AND (bl.ban_valid_until IS NULL OR bl.ban_valid_until >= $5::date) AND (bl.ban_scope::text = 'NETWORK_WIDE' OR bl.branch_id = $3::uuid)
        AND (bl.member_id = $2::uuid OR ($4::text <> '' AND LENGTH($4::text) >= 7 AND RIGHT(REGEXP_REPLACE(COALESCE(bl.phone, ''), '\\D', '', 'g'), 10) = $4::text)) LIMIT 1`,
      [libraryId, member.id, member.branch_id, digits, businessDate],
    )) as Array<{ id: string }>;
    if (blRows.length > 0) throw new ManagerFinanceRenewalsConflictException('Blacklisted member cannot be renewed');
    return member;
  }

  private async resolvePlan(manager: EntityManager, libraryId: string, planId: string | null) {
    const rows = (planId
      ? await manager.query(`SELECT id, COALESCE(price_minor, 0)::bigint::text AS price_minor_text, duration_days, currency FROM public.admin_membership_plans WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`, [libraryId, planId])
      : await manager.query(`SELECT id, COALESCE(price_minor, 0)::bigint::text AS price_minor_text, duration_days, currency FROM public.admin_membership_plans WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`, [libraryId])
    ) as Array<{ id: string; price_minor_text: string; duration_days: number; currency: string }>;
    if (!rows[0]) throw new ManagerFinanceRenewalsNotFoundException('Membership plan not found');
    return rows[0];
  }
}
