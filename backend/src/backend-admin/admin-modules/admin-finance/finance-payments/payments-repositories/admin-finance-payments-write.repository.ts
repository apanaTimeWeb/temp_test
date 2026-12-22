// RESPONSIBILITY: Parameterized write SQL queries for payments, member balances, coupons, double-entry ledger, audit, and outbox.
// FLOW: AdminFinancePaymentsRepository -> write.repository.ts -> PostgreSQL

import { randomBytes, randomUUID } from 'node:crypto';

import { ADMIN_FINANCE_PAYMENTS_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants.js';
import {
  AdminFinancePaymentsConflictException,
  AdminFinancePaymentsTransactionFailedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminFinancePaymentAuditLogInput,
  AdminFinancePaymentCreateInput,
  AdminFinancePaymentOutboxEventInput,
  AdminPaymentDbRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types.js';

const RETURNING_PAYMENT_SQL = `RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, receipt_number,
  member_id::text AS member_id,
  (SELECT m.name FROM public.admin_members m WHERE m.id = public.admin_payments.member_id AND m.library_id = public.admin_payments.library_id AND m.deleted_at IS NULL LIMIT 1) AS student_name,
  (SELECT m.member_code FROM public.admin_members m WHERE m.id = public.admin_payments.member_id AND m.library_id = public.admin_payments.library_id AND m.deleted_at IS NULL LIMIT 1) AS smart_id,
  (SELECT m.phone FROM public.admin_members m WHERE m.id = public.admin_payments.member_id AND m.library_id = public.admin_payments.library_id AND m.deleted_at IS NULL LIMIT 1) AS student_phone,
  (SELECT m.email FROM public.admin_members m WHERE m.id = public.admin_payments.member_id AND m.library_id = public.admin_payments.library_id AND m.deleted_at IS NULL LIMIT 1) AS student_email,
  (SELECT b.name FROM public.branches b WHERE b.id = public.admin_payments.branch_id AND b.library_id = public.admin_payments.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
  coupon_id::text AS coupon_id, payment_date::text AS payment_date,
  amount_minor::text AS amount_minor, late_fee_minor::text AS late_fee_minor, currency,
  mode, txn_id, received_by, status, remark, created_at`;

export async function insertPaymentAndSyncLedger(
  manager: EntityManager,
  input: AdminFinancePaymentCreateInput,
): Promise<AdminPaymentDbRow> {
  const receiptNumber = `REC-${input.paymentDate.slice(0, 4)}-${randomBytes(4).toString('hex').toUpperCase()}`;
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_payments
         (id, library_id, branch_id, receipt_number, member_id, coupon_id, payment_date, amount_minor, late_fee_minor,
          currency, mode, txn_id, received_by, status, remark, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::uuid, $6::uuid, $7::date, $8::bigint, $9::bigint,
               $10, $11::public.admin_payments_mode_enum, $12, $13, 'PAID'::public.admin_payments_status_enum, $14, 0)
       ${RETURNING_PAYMENT_SQL}`,
      [randomUUID(), input.libraryId, input.branchId, receiptNumber, input.memberId, input.couponId, input.paymentDate, String(input.amountMinor), String(input.lateFeeMinor), input.currency, input.mode, input.txnId, input.receivedBy, input.remark],
    ),
  ) as AdminPaymentDbRow[];
  if (!rows[0]) throw new AdminFinancePaymentsTransactionFailedException();

  await manager.query(
    `UPDATE public.admin_members
        SET total_paid_minor = total_paid_minor + $3::bigint,
            due_fee_minor = GREATEST(0, due_fee_minor - $3::bigint),
            fee_status = (CASE WHEN GREATEST(0, due_fee_minor - $3::bigint) = 0 THEN 'PAID' ELSE 'DUE' END)::public.admin_members_fee_status_enum,
            revision = revision + 1,
            updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
    [input.libraryId, input.memberId, String(input.amountMinor)],
  );

  if (input.couponId) {
    const redeemed = extractReturningRows(
      await manager.query(
        `UPDATE public.admin_coupons
            SET used_count = used_count + 1, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND id = $2::uuid
            AND status::text = 'ACTIVE'
            AND (valid_until IS NULL OR valid_until >= $3::date)
            AND used_count < max_uses AND deleted_at IS NULL
          RETURNING id`,
        [input.libraryId, input.couponId, input.paymentDate],
      ),
    ) as Array<{ id: string }>;
    if (redeemed.length === 0) throw new AdminFinancePaymentsConflictException('FINANCE.COUPON.REDEMPTION_FAILED');
  }

  const totalMinor = BigInt(input.amountMinor) + BigInt(input.lateFeeMinor);
  if (totalMinor > 0n) {
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
         ($1::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'DEBIT', $4::bigint, $5),
         ($6::uuid, $2::uuid, $3::uuid, 'MEMBER_FEE_REVENUE', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), input.libraryId, journalId, totalMinor.toString(), input.currency, randomUUID()],
    );
  }
  return rows[0];
}

export async function reversePaymentAndPostJournal(
  manager: EntityManager,
  libraryId: string,
  paymentId: string,
  branchId?: string,
): Promise<AdminPaymentDbRow | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_payments
          SET status = 'REVERSED'::public.admin_payments_status_enum,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND status::text IN ('PAID', 'COMPLETED') AND deleted_at IS NULL
        ${RETURNING_PAYMENT_SQL}`,
      [libraryId, paymentId, branchId ?? null],
    ),
  ) as AdminPaymentDbRow[];
  const rev = rows[0];
  if (!rev) return null;

  const totalMinor = BigInt(rev.amount_minor) + BigInt(rev.late_fee_minor ?? '0');
  await manager.query(
    `UPDATE public.admin_members
        SET total_paid_minor = GREATEST(0, total_paid_minor - $3::bigint),
            due_fee_minor = due_fee_minor + $4::bigint,
            fee_status = (CASE WHEN due_fee_minor + $4::bigint > 0 THEN 'DUE' ELSE 'PAID' END)::public.admin_members_fee_status_enum,
            revision = revision + 1,
            updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
    [libraryId, rev.member_id, totalMinor.toString(), String(rev.amount_minor)],
  );

  await manager.query(
    `UPDATE public.manager_fines
        SET payment_id = NULL,
            paid_at = NULL,
            status = (CASE WHEN COALESCE(waived_minor, 0) > 0 THEN 'PARTIAL' ELSE 'PENDING' END)::public.manager_fines_status_enum,
            updated_at = CURRENT_TIMESTAMP
      WHERE library_id = $1::uuid AND payment_id = $2::uuid AND deleted_at IS NULL`,
    [libraryId, rev.id],
  );

  if (rev.coupon_id) {
    await manager.query(
      `UPDATE public.admin_coupons
          SET used_count = GREATEST(0, used_count - 1),
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, rev.coupon_id],
    );
  }

  if (totalMinor > 0n) {
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
         ($1::uuid, $2::uuid, $3::uuid, 'MEMBER_FEE_REVENUE', 'DEBIT', $4::bigint, $5),
         ($6::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), libraryId, journalId, totalMinor.toString(), rev.currency, randomUUID()],
    );
  }
  return rev;
}

export async function insertPaymentAuditLog(manager: EntityManager, input: AdminFinancePaymentAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_payment', $6, $7::uuid, $8::jsonb, $9::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertPaymentOutboxEvent(manager: EntityManager, input: AdminFinancePaymentOutboxEventInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::integer, NOW(), 0, 'PENDING')`,
    [randomUUID(), randomUUID(), input.eventType, input.aggregateId, JSON.stringify(input.payload), ADMIN_FINANCE_PAYMENTS_EVENT_SCHEMA_VERSION],
  );
}
