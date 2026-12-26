// RESPONSIBILITY: Parameterized write SQL queries for refunds, balanced ledger entries, audit_logs, and outbox_events.
// FLOW: AdminFinanceRefundsRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { ADMIN_FINANCE_REFUNDS_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-constants/admin-finance-refunds.constants.js';
import {
  AdminFinanceRefundsConflictException,
  AdminFinanceRefundsTransactionFailedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-exceptions/admin-finance-refunds.exceptions.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { mapRefundRow } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-mappers/admin-finance-refunds.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminFinanceRefundDomain } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-domain/admin-finance-refunds.domain.js';
import type {
  RefundAuditLogInput,
  RefundCreateInput,
  RefundOutboxEventInput,
  RefundSqlRow,
  RefundStatusUpdateInput,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-types/admin-finance-refunds.types.js';

const RETURNING_REFUND_COLS = `
  id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
  (SELECT b.name FROM public.branches b WHERE b.id = public.admin_refunds.branch_id AND b.library_id = public.admin_refunds.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
  member_id::text AS member_id,
  (SELECT m.name FROM public.admin_members m WHERE m.id = public.admin_refunds.member_id AND m.library_id = public.admin_refunds.library_id AND m.deleted_at IS NULL LIMIT 1) AS student_name,
  (SELECT m.member_code FROM public.admin_members m WHERE m.id = public.admin_refunds.member_id AND m.library_id = public.admin_refunds.library_id AND m.deleted_at IS NULL LIMIT 1) AS smart_id,
  (SELECT m.phone FROM public.admin_members m WHERE m.id = public.admin_refunds.member_id AND m.library_id = public.admin_refunds.library_id AND m.deleted_at IS NULL LIMIT 1) AS student_phone,
  (SELECT m.email FROM public.admin_members m WHERE m.id = public.admin_refunds.member_id AND m.library_id = public.admin_refunds.library_id AND m.deleted_at IS NULL LIMIT 1) AS student_email,
  payment_id::text AS payment_id, security_deposit_id::text AS security_deposit_id,
  exit_date, deposit_held_minor::text AS deposit_held_minor,
  deduction_amount_minor::text AS deduction_amount_minor, refund_amount_minor::text AS refund_amount_minor,
  currency, reason, payment_method, rejection_reason, transaction_utr, beneficiary_account, receipt_number, notes, processed_date,
  status::text AS status, processed_by, created_at`;

export async function insertRefundRecord(
  manager: EntityManager,
  input: RefundCreateInput,
): Promise<AdminFinanceRefundDomain> {
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_refunds
         (id, library_id, branch_id, member_id, payment_id, security_deposit_id, exit_date,
          deposit_held_minor, deduction_amount_minor, refund_amount_minor, currency, reason,
          payment_method, status, processed_by, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date,
               $8::bigint, $9::bigint, $10::bigint, $11, $12, $13,
               'PENDING'::public.admin_refunds_status_enum, $14, 0)
       RETURNING ${RETURNING_REFUND_COLS}`,
      [
        randomUUID(),
        input.libraryId,
        input.branchId,
        input.memberId,
        input.paymentId,
        input.securityDepositId,
        input.exitDate,
        String(input.depositHeldMinor),
        String(input.deductionAmountMinor),
        String(input.refundAmountMinor),
        input.currency,
        input.reason,
        input.paymentMethod,
        input.processedBy,
      ],
    ),
  ) as RefundSqlRow[];
  if (!rows[0]) throw new AdminFinanceRefundsTransactionFailedException();
  return mapRefundRow(rows[0]);
}

export async function updateRefundRecordAndLedger(
  manager: EntityManager,
  libraryId: string,
  refundId: string,
  input: RefundStatusUpdateInput,
  branchId?: string,
): Promise<AdminFinanceRefundDomain | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_refunds
          SET status = $3::public.admin_refunds_status_enum,
              processed_by = $4,
              rejection_reason = COALESCE($5, rejection_reason),
              payment_method = COALESCE($7, payment_method),
              transaction_utr = COALESCE($8, transaction_utr),
              beneficiary_account = COALESCE($9, beneficiary_account),
              receipt_number = COALESCE($10, receipt_number),
              notes = COALESCE($11, notes),
              processed_date = CASE
                WHEN $3::text IN ('PROCESSED', 'DISBURSED') THEN COALESCE(
                  (SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date
                     FROM public.libraries l
                    WHERE l.id = $1::uuid AND l.deleted_at IS NULL
                    LIMIT 1),
                  CURRENT_DATE
                )
                ELSE processed_date
              END,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid
          AND id = $2::uuid
          AND ($6::uuid IS NULL OR branch_id = $6::uuid)
          AND status::text NOT IN ('PROCESSED', 'DISBURSED', 'REJECTED')
          AND deleted_at IS NULL
        RETURNING ${RETURNING_REFUND_COLS}`,
      [libraryId, refundId, input.status, input.processedBy, input.rejectionReason, branchId ?? null, input.paymentMethod, input.transactionUtr ?? null, input.beneficiaryAccount ?? null, input.receiptNumber ?? null, input.notes ?? null],
    ),
  ) as RefundSqlRow[];
  if (!rows[0]) return null;
  const settled = rows[0];
  if (input.status === 'PROCESSED' || input.status === 'DISBURSED') {
    if (settled.security_deposit_id) {
      const updatedDeposits = extractReturningRows(
        await manager.query(
          `UPDATE public.admin_security_deposits
              SET status = 'REFUNDED'::public.admin_security_deposits_status_enum,
                  refunded_date = COALESCE(refunded_date, CURRENT_DATE),
                  revision = revision + 1,
                  updated_at = CURRENT_TIMESTAMP
            WHERE library_id = $1::uuid AND id = $2::uuid AND status::text = 'HELD' AND deleted_at IS NULL
            RETURNING id::text AS id`,
          [libraryId, settled.security_deposit_id],
        ),
      ) as Array<{ id: string }>;
      if (updatedDeposits.length !== 1) {
        throw new AdminFinanceRefundsConflictException('Security deposit is already refunded or forfeited');
      }
    }
    if (BigInt(settled.refund_amount_minor) > 0n) {
      const journalId = randomUUID();
      const debitAccount = settled.security_deposit_id ? 'SECURITY_DEPOSIT_LIABILITY' : 'MEMBER_REFUND_EXPENSE';
      const pmUpper = (input.paymentMethod ?? settled.payment_method ?? '').toUpperCase();
      const creditAccount = pmUpper.includes('UPI')
        ? 'UPI_CLEARING'
        : (pmUpper.includes('BANK') || pmUpper.includes('IMPS') || pmUpper.includes('NEFT') || pmUpper.includes('RTGS'))
          ? 'BANK_SETTLEMENT'
          : 'CASH_RECEIPTS';
      await manager.query(
        `INSERT INTO public.ledger_entries
           (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES
           ($1::uuid, $2::uuid, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
           ($7::uuid, $2::uuid, $3::uuid, $8, 'CREDIT', $5::bigint, $6)`,
        [randomUUID(), libraryId, journalId, debitAccount, String(settled.refund_amount_minor), settled.currency, randomUUID(), creditAccount],
      );
    }
    if (settled.payment_id && BigInt(settled.refund_amount_minor) > 0n) {
      await manager.query(
        `UPDATE public.admin_payments
            SET status = 'REFUNDED'::public.admin_payments_status_enum,
                revision = revision + 1,
                updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND id = $2::uuid
            AND status::text IN ('PAID', 'COMPLETED')
            AND amount_minor <= $3::bigint AND deleted_at IS NULL`,
        [libraryId, settled.payment_id, String(settled.refund_amount_minor)],
      );
    }
  }
  return mapRefundRow(settled);
}

export async function insertRefundAuditLog(manager: EntityManager, input: RefundAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_refund', $6, $7::uuid, $8::jsonb, $9::jsonb)`,
    [
      randomUUID(),
      input.libraryId,
      input.actorId,
      input.actorRole,
      input.operation,
      input.resourceId,
      input.requestId,
      input.oldValue ? JSON.stringify(input.oldValue) : null,
      input.newValue ? JSON.stringify(input.newValue) : null,
    ],
  );
}

export async function insertRefundOutboxEvent(manager: EntityManager, input: RefundOutboxEventInput): Promise<void> {
  const eventId = randomUUID();
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::integer, NOW(), 0, 'PENDING')`,
    [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_FINANCE_REFUNDS_EVENT_SCHEMA_VERSION],
  );
}
