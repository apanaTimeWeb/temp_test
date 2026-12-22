// RESPONSIBILITY: Transactional SQL write repository for creating, updating, and fulfilling payment promises.
// FLOW: ManagerFinancePaymentPromisesService -> ManagerFinancePaymentPromisesRepository -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerFinancePaymentPromisesConflictException,
  ManagerFinancePaymentPromisesForbiddenException,
  ManagerFinancePaymentPromisesNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-exceptions/manager-finance-payment-promises.exceptions.js';
import {
  parseSafePtpMinor,
  ptpMinorToSafeNumber,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-mappers/manager-finance-payment-promises.mapper.js';
import {
  recordPtpAuditAndOutbox,
  upsertMemberTrustScoreTx,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises-audit.helper.js';
import { ManagerFinancePaymentPromisesReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinancePaymentPromiseDomain } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-domain/manager-finance-payment-promises.domain.js';
import type {
  ManagerPtpActorContext,
  ManagerPtpCreateInput,
  ManagerPtpLockedRow,
  ManagerPtpUpdateInput,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-types/manager-finance-payment-promises.types.js';

@Injectable()
export class ManagerFinancePaymentPromisesRepository {
  constructor(private readonly readRepo: ManagerFinancePaymentPromisesReadRepository) {}

  /** Creates a new payment promise after verifying member tenant and branch ownership. */
  async createPromise(
    manager: EntityManager,
    libraryId: string,
    input: ManagerPtpCreateInput,
    actor: ManagerPtpActorContext,
  ): Promise<ManagerFinancePaymentPromiseDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, currency FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, input.memberId],
    )) as Array<{ id: string; branch_id: string; currency: string }>;
    const member = memberRows[0];
    if (!member) throw new ManagerFinancePaymentPromisesNotFoundException('Member not found');
    if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) {
      throw new ManagerFinancePaymentPromisesForbiddenException('Cross-branch access denied');
    }

    const id = randomUUID();
    const amountBig = BigInt(input.promisedAmountMinor);
    await manager.query(
      `INSERT INTO public.manager_payment_promises (
        id, library_id, branch_id, member_id, promised_amount_minor, currency,
        expected_date, times_changed, status, notes
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6,
        $7::date, 0, 'PENDING'::public.manager_payment_promises_status_enum, $8
      )`,
      [id, libraryId, member.branch_id, member.id, amountBig.toString(), member.currency || 'INR', input.expectedDate, input.notes],
    );

    await upsertMemberTrustScoreTx(manager, libraryId, member.branch_id, member.id);

    await recordPtpAuditAndOutbox(manager, {
      actor, libraryId, resourceType: 'manager_payment_promises', resourceId: id,
      operation: 'FINANCE_PTP_CREATED', detail: `Created payment promise for ${input.expectedDate}`,
      oldValue: {}, newValue: { memberId: member.id, promisedAmountMinor: input.promisedAmountMinor, expectedDate: input.expectedDate, status: 'PENDING' },
    });
    return this.readRepo.getById(manager, libraryId, id, input.businessDate, actor);
  }

  /** Reschedules or updates an open payment promise with FOR UPDATE lock and state guard. */
  async updatePromise(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerPtpUpdateInput,
    actor: ManagerPtpActorContext,
  ): Promise<ManagerFinancePaymentPromiseDomain> {
    const existing = await this.lockPromise(manager, libraryId, id, actor);
    if (existing.status === 'FULFILLED' || existing.status === 'BROKEN') {
      throw new ManagerFinancePaymentPromisesConflictException(`Payment promise is already ${existing.status}`);
    }
    const dateChanged = Boolean(input.expectedDate && input.expectedDate !== existing.expected_date);
    const nextAmountStr = input.promisedAmountMinor !== undefined ? BigInt(input.promisedAmountMinor).toString() : null;

    await manager.query(
      `UPDATE public.manager_payment_promises
          SET expected_date = COALESCE($3::date, expected_date),
              promised_amount_minor = COALESCE($4::bigint, promised_amount_minor),
              notes = COALESCE($5, notes),
              times_changed = times_changed + $6,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $7::uuid AND deleted_at IS NULL`,
      [libraryId, existing.branch_id, input.expectedDate ?? null, nextAmountStr, input.notes ?? null, dateChanged ? 1 : 0, id],
    );

    await upsertMemberTrustScoreTx(manager, libraryId, existing.branch_id, existing.member_id);

    await recordPtpAuditAndOutbox(manager, {
      actor, libraryId, resourceType: 'manager_payment_promises', resourceId: id,
      operation: 'FINANCE_PTP_UPDATED', detail: `Updated payment promise ${id}`,
      oldValue: { expectedDate: existing.expected_date, promisedAmountMinor: ptpMinorToSafeNumber(parseSafePtpMinor(existing.promised_amount_minor_text, 'promisedAmountMinor'), 'promisedAmountMinor') },
      newValue: { expectedDate: input.expectedDate ?? existing.expected_date, promisedAmountMinor: input.promisedAmountMinor ?? ptpMinorToSafeNumber(parseSafePtpMinor(existing.promised_amount_minor_text, 'promisedAmountMinor'), 'promisedAmountMinor'), dateChanged },
    });
    return this.readRepo.getById(manager, libraryId, id, input.businessDate, actor);
  }

  /** Marks promise FULFILLED atomically, records admin_payments + member balance update + audit + FINANCE.PAYMENT.CREATED outbox. */
  async markPaid(
    manager: EntityManager,
    libraryId: string,
    id: string,
    businessDate: string,
    actor: ManagerPtpActorContext,
  ): Promise<ManagerFinancePaymentPromiseDomain> {
    const promise = await this.lockPromise(manager, libraryId, id, actor);
    if (promise.status === 'FULFILLED') {
      throw new ManagerFinancePaymentPromisesConflictException('PAYMENT_PROMISE.ALREADY_FULFILLED');
    }
    const amountBig = parseSafePtpMinor(promise.promised_amount_minor_text, 'promised_amount_minor');
    const paymentId = randomUUID();
    const receiptNumber = `RCP-PTP-${businessDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const currency = promise.currency || 'INR';
    const receivedBy = actor.actorId?.trim() || 'Manager';

    await manager.query(
      `UPDATE public.manager_payment_promises
          SET status = 'FULFILLED'::public.manager_payment_promises_status_enum,
              fulfilled_date = $3::date, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, promise.branch_id, businessDate, id],
    );
    await manager.query(
      `INSERT INTO public.admin_payments (
        id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor,
        late_fee_minor, currency, mode, received_by, status, remark
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint,
        0, $8, 'CASH'::public.admin_payments_mode_enum, $9, 'PAID'::public.admin_payments_status_enum, 'Payment promise fulfilled'
      )`,
      [paymentId, libraryId, promise.branch_id, receiptNumber, promise.member_id, businessDate, amountBig.toString(), currency, receivedBy],
    );
    await manager.query(
      `UPDATE public.admin_members
          SET total_paid_minor = COALESCE(total_paid_minor, 0) + $3::bigint,
              due_fee_minor = GREATEST(0, COALESCE(due_fee_minor, 0) - $3::bigint),
              fee_status = (CASE WHEN GREATEST(0, COALESCE(due_fee_minor, 0) - $3::bigint) = 0 THEN 'PAID' ELSE 'DUE' END)::public.admin_members_fee_status_enum,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, promise.branch_id, amountBig.toString(), promise.member_id],
    );
    await manager.query(
      `UPDATE public.manager_member_subscriptions
          SET paid_amount_minor = paid_amount_minor + $4::bigint,
              due_amount_minor = GREATEST(0, due_amount_minor - $4::bigint),
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid
          AND id = (
            SELECT id FROM public.manager_member_subscriptions
             WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
               AND status = 'ACTIVE'::public.manager_member_subscriptions_status_enum AND deleted_at IS NULL
             ORDER BY created_at DESC, id DESC LIMIT 1
          )`,
      [libraryId, promise.branch_id, promise.member_id, amountBig.toString()],
    );

    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
         ($1::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'DEBIT', $4::bigint, $5),
         ($6::uuid, $2::uuid, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), libraryId, randomUUID(), amountBig.toString(), currency, randomUUID()],
    );

    await upsertMemberTrustScoreTx(manager, libraryId, promise.branch_id, promise.member_id);

    const amountMinor = ptpMinorToSafeNumber(amountBig, 'promisedAmountMinor');
    await recordPtpAuditAndOutbox(manager, {
      actor, libraryId, resourceType: 'admin_payments', resourceId: paymentId,
      operation: 'FINANCE_PTP_FULFILLED', detail: `Fulfilled payment promise via receipt ${receiptNumber}`,
      oldValue: { status: promise.status },
      newValue: { paymentId, receiptNumber, amountMinor, status: 'FULFILLED', fulfilledDate: businessDate },
      paymentOutbox: { paymentId, payload: { promiseId: id, memberId: promise.member_id, branchId: promise.branch_id, receiptNumber, amountMinor, mode: 'CASH', paymentDate: businessDate, currency } },
    });
    return this.readRepo.getById(manager, libraryId, id, businessDate, actor);
  }

  private async lockPromise(
    manager: EntityManager,
    libraryId: string,
    id: string,
    actor: ManagerPtpActorContext,
  ): Promise<ManagerPtpLockedRow> {
    const rows = (await manager.query(
      `SELECT id, branch_id, member_id, COALESCE(promised_amount_minor, 0)::bigint::text AS promised_amount_minor_text,
              expected_date::text AS expected_date, currency, status::text AS status
         FROM public.manager_payment_promises
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id],
    )) as ManagerPtpLockedRow[];
    const promise = rows[0];
    if (!promise) throw new ManagerFinancePaymentPromisesNotFoundException('Payment promise not found');
    if (actor.actorBranchId && promise.branch_id !== actor.actorBranchId) {
      throw new ManagerFinancePaymentPromisesForbiddenException('Cross-branch access denied');
    }
    return promise;
  }
}
