// RESPONSIBILITY: Transactional settlement helper for fulfilling a payment promise with mode clearing accounts and guards.
// FLOW: ManagerFinancePaymentPromisesRepository -> fulfillPaymentPromiseTx -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import type { ManagerPaymentPromiseMode } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-constants/manager-finance-payment-promises.constants.js';
import {
  ManagerFinancePaymentPromisesConflictException,
  ManagerFinancePaymentPromisesNotFoundException,
  ManagerFinancePaymentPromisesValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-exceptions/manager-finance-payment-promises.exceptions.js';
import {
  parseSafePtpMinor,
  ptpMinorToSafeNumber,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-mappers/manager-finance-payment-promises.mapper.js';
import {
  isPtpMemberBlacklistedTx,
  recordPtpAuditAndOutbox,
  upsertMemberTrustScoreTx,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerPtpActorContext,
  ManagerPtpLockedRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-types/manager-finance-payment-promises.types.js';

const DEBIT_ACCOUNT_MAP: Readonly<Record<string, string>> = {
  UPI: 'UPI_CLEARING',
  CARD: 'CARD_SETTLEMENT',
  BANK: 'BANK_SETTLEMENT',
  BANK_TRANSFER: 'BANK_SETTLEMENT',
};

export async function fulfillPaymentPromiseTx(
  manager: EntityManager,
  libraryId: string,
  promise: ManagerPtpLockedRow,
  businessDate: string,
  actor: ManagerPtpActorContext,
  payment: { readonly mode?: ManagerPaymentPromiseMode; readonly txnId?: string } = {},
): Promise<void> {
  if (promise.status === 'FULFILLED' || promise.status === 'BROKEN') {
    throw new ManagerFinancePaymentPromisesConflictException(`PAYMENT_PROMISE.INVALID_TRANSITION_${promise.status}`);
  }
  const mode: ManagerPaymentPromiseMode = payment.mode ?? 'CASH';
  const amountBig = parseSafePtpMinor(promise.promised_amount_minor_text, 'promised_amount_minor');
  const memRows = (await manager.query(
    `SELECT id, status::text AS status, phone, currency, COALESCE(due_fee_minor, 0)::bigint::text AS due_fee_minor_text
       FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL FOR UPDATE`,
    [libraryId, promise.branch_id, promise.member_id],
  )) as Array<{ id: string; status?: string; phone?: string | null; currency?: string | null; due_fee_minor_text?: string | null }>;
  const mem = memRows[0];
  if (!mem) throw new ManagerFinancePaymentPromisesNotFoundException('Member not found');
  if (mem.currency && promise.currency && mem.currency.toUpperCase() !== promise.currency.toUpperCase()) {
    throw new ManagerFinancePaymentPromisesValidationException('Payment promise currency does not match member currency');
  }
  if ((mem.status ?? '').toUpperCase() === 'BLOCKED' || (await isPtpMemberBlacklistedTx(manager, libraryId, promise.branch_id, promise.member_id, mem.phone, businessDate))) {
    throw new ManagerFinancePaymentPromisesConflictException('Blocked or blacklisted member cannot settle promise');
  }
  const currentDueBig = parseSafePtpMinor(mem.due_fee_minor_text ?? '0', 'due_fee_minor');
  if (currentDueBig <= 0n) {
    throw new ManagerFinancePaymentPromisesConflictException('Member has no pending due balance to settle');
  }
  if (amountBig > currentDueBig) {
    throw new ManagerFinancePaymentPromisesValidationException('Promised amount exceeds current member due balance');
  }
  const lockedDayRows = (await manager.query(
    `SELECT id FROM public.admin_daily_settlements
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
        AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
    [libraryId, promise.branch_id, businessDate.slice(0, 10)],
  )) as Array<{ id: string }>;
  if (lockedDayRows.length > 0) {
    throw new ManagerFinancePaymentPromisesConflictException('Daily settlement for this date is APPROVED and locked; promise payments cannot be recorded.');
  }

  const paymentId = randomUUID();
  const receiptNumber = `RCP-PTP-${businessDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
  const currency = promise.currency || 'INR';
  const rawActor = actor.actorId?.trim();
  let receivedBy = 'SYSTEM';
  if (rawActor && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawActor)) {
    const actorRows = (await manager.query(
      `SELECT COALESCE(
         (SELECT NULLIF(BTRIM(st.name), '') FROM public.admin_staff st
           WHERE st.library_id = $2::uuid AND st.deleted_at IS NULL
             AND (st.id::text = $1 OR st.master_user_id::text = $1)
           LIMIT 1),
         (SELECT COALESCE(NULLIF(BTRIM(u.display_name), ''), NULLIF(BTRIM(u.email), ''))
            FROM public.users u
           WHERE u.id = $1::uuid AND u.deleted_at IS NULL
           LIMIT 1),
         'SYSTEM'
       ) AS display_name`,
      [rawActor, libraryId],
    )) as Array<{ display_name?: string | null }>;
    const resolved = actorRows[0]?.display_name?.trim();
    receivedBy = resolved && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(resolved) ? resolved : 'SYSTEM';
  } else if (rawActor) {
    receivedBy = rawActor;
  }
  const debitAccount = DEBIT_ACCOUNT_MAP[String(mode).toUpperCase()] ?? 'CASH_RECEIPTS';

  await manager.query(
    `UPDATE public.manager_payment_promises SET status = 'FULFILLED'::public.manager_payment_promises_status_enum, fulfilled_date = $3::date, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
    [libraryId, promise.branch_id, businessDate, promise.id],
  );
  await manager.query(
    `INSERT INTO public.admin_payments (id, library_id, branch_id, receipt_number, member_id, payment_date, amount_minor, late_fee_minor, currency, mode, txn_id, received_by, status, remark)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::date, $7::bigint, 0, $8, $9::public.admin_payments_mode_enum, $10, $11, 'PAID'::public.admin_payments_status_enum, 'Payment promise fulfilled')`,
    [paymentId, libraryId, promise.branch_id, receiptNumber, promise.member_id, businessDate, amountBig.toString(), currency, mode, payment.txnId ?? null, receivedBy],
  );
  await manager.query(
    `UPDATE public.admin_members SET total_paid_minor = COALESCE(total_paid_minor, 0) + $3::bigint, due_fee_minor = GREATEST(0, COALESCE(due_fee_minor, 0) - $3::bigint),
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
             AND status IN (
               'ACTIVE'::public.manager_member_subscriptions_status_enum,
               'EXPIRED'::public.manager_member_subscriptions_status_enum
             )
             AND deleted_at IS NULL
           ORDER BY CASE WHEN status = 'ACTIVE'::public.manager_member_subscriptions_status_enum THEN 0 ELSE 1 END,
                    created_at DESC, id DESC
           LIMIT 1
        )`,
    [libraryId, promise.branch_id, promise.member_id, amountBig.toString()],
  );
  await manager.query(
    `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
     VALUES ($1::uuid, $2::uuid, $7::uuid, 'PAYMENT', $8::uuid, $9::date, $3::uuid, $10, 'DEBIT', $4::bigint, $5),
            ($6::uuid, $2::uuid, $7::uuid, 'PAYMENT', $8::uuid, $9::date, $3::uuid, 'ACCOUNTS_RECEIVABLE', 'CREDIT', $4::bigint, $5)`,
    [randomUUID(), libraryId, randomUUID(), amountBig.toString(), currency, randomUUID(), promise.branch_id, paymentId, businessDate, debitAccount],
  );
  await upsertMemberTrustScoreTx(manager, libraryId, promise.branch_id, promise.member_id);
  const amountMinor = ptpMinorToSafeNumber(amountBig, 'promisedAmountMinor');
  await recordPtpAuditAndOutbox(manager, {
    actor, libraryId, resourceType: 'admin_payments', resourceId: paymentId,
    operation: 'FINANCE_PTP_FULFILLED', detail: `Fulfilled payment promise via receipt ${receiptNumber}`,
    oldValue: { status: promise.status },
    newValue: { paymentId, receiptNumber, amountMinor, mode, status: 'FULFILLED', fulfilledDate: businessDate },
    paymentOutbox: { paymentId, payload: { promiseId: promise.id, memberId: promise.member_id, branchId: promise.branch_id, receiptNumber, amountMinor, mode, paymentDate: businessDate, currency } },
  });
}
