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
  currency, reason, payment_method, rejection_reason, transaction_utr, beneficiary_account, receipt_number, notes, processed_date::text AS processed_date,
  status::text AS status, processed_by, created_at`;

export async function insertRefundRecord(
  manager: EntityManager,
  input: RefundCreateInput,
): Promise<AdminFinanceRefundDomain> {
  const tzRows = (await manager.query(
    `SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date::text AS tenant_today
       FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1`,
    [input.libraryId],
  )) as Array<{ tenant_today?: string | null }>;
  const lockDate = tzRows[0]?.tenant_today ? String(tzRows[0].tenant_today).slice(0, 10) : new Date().toISOString().slice(0, 10);
  const lockedDayRows = (await manager.query(
    `SELECT id FROM public.admin_daily_settlements
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
        AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
    [input.libraryId, input.branchId, lockDate],
  )) as Array<{ id: string }>;
  if (lockedDayRows.length > 0) {
    throw new AdminFinanceRefundsConflictException('Daily settlement for this date is APPROVED and locked; refunds cannot be created.');
  }
  const resolvedActor = await resolveRefundActorDisplayName(manager, input.libraryId, input.processedBy);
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
        resolvedActor,
      ],
    ),
  ) as RefundSqlRow[];
  if (!rows[0]) throw new AdminFinanceRefundsTransactionFailedException();
  return mapRefundRow(rows[0]);
}

async function resolveRefundActorDisplayName(manager: EntityManager, libraryId: string, rawActor: string | null | undefined): Promise<string> {
  const raw = rawActor?.trim() ?? '';
  if (!raw) return 'Admin';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)) return raw.slice(0, 120);
  const staff = (await manager.query(
    `SELECT NULLIF(BTRIM(name), '') AS name FROM public.admin_staff WHERE library_id = $1::uuid AND deleted_at IS NULL AND (id = $2::uuid OR master_user_id = $2::uuid) LIMIT 1`,
    [libraryId, raw],
  )) as Array<{ name?: string | null }>;
  if (staff[0]?.name) return staff[0].name.slice(0, 120);
  const users = (await manager.query(
    `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), '')) AS name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [raw],
  )) as Array<{ name?: string | null }>;
  return users[0]?.name?.slice(0, 120) || 'Admin';
}

export async function updateRefundRecordAndLedger(
  manager: EntityManager,
  libraryId: string,
  refundId: string,
  input: RefundStatusUpdateInput,
  branchId?: string,
): Promise<AdminFinanceRefundDomain | null> {
  const resolvedActor = await resolveRefundActorDisplayName(manager, libraryId, input.processedBy);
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
      [libraryId, refundId, input.status, resolvedActor, input.rejectionReason, branchId ?? null, input.paymentMethod, input.transactionUtr ?? null, input.beneficiaryAccount ?? null, input.receiptNumber ?? null, input.notes ?? null],
    ),
  ) as RefundSqlRow[];
  if (!rows[0]) return null;
  const settled = rows[0];
  if (input.status === 'PROCESSED' || input.status === 'DISBURSED') {
    const tzRows = (await manager.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date::text AS tenant_today
         FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ tenant_today?: string | null }>;
    const rawProcessedDate = settled.processed_date as unknown;
    const processedIso =
      typeof rawProcessedDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawProcessedDate)
        ? rawProcessedDate.slice(0, 10)
        : rawProcessedDate instanceof Date && !Number.isNaN(rawProcessedDate.getTime())
          ? `${rawProcessedDate.getFullYear()}-${String(rawProcessedDate.getMonth() + 1).padStart(2, '0')}-${String(rawProcessedDate.getDate()).padStart(2, '0')}`
          : null;
    const entryDate = processedIso
      || (tzRows[0]?.tenant_today ? String(tzRows[0].tenant_today).slice(0, 10) : new Date().toISOString().slice(0, 10));
    const lockedDayRows = (await manager.query(
      `SELECT id FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date
          AND status::text = 'APPROVED' AND deleted_at IS NULL LIMIT 1`,
      [libraryId, settled.branch_id, entryDate],
    )) as Array<{ id: string }>;
    if (lockedDayRows.length > 0) {
      throw new AdminFinanceRefundsConflictException('Daily settlement for this date is APPROVED and locked; refund cannot be disbursed.');
    }
    const pmUpper = (input.paymentMethod ?? settled.payment_method ?? '').toUpperCase();
    const creditAccount = pmUpper.includes('UPI')
      ? 'UPI_CLEARING'
      : pmUpper.includes('CARD')
        ? 'CARD_SETTLEMENT'
        : (pmUpper.includes('BANK') || pmUpper.includes('IMPS') || pmUpper.includes('NEFT') || pmUpper.includes('RTGS'))
          ? 'BANK_SETTLEMENT'
          : 'CASH_RECEIPTS';

    if (settled.security_deposit_id) {
      const depPostedRows = (await manager.query(
        `SELECT COALESCE(SUM(CASE WHEN account_id IN ('DEPOSIT_FORFEIT_INCOME', 'LOST_KEY_INCOME') AND direction = 'CREDIT' THEN amount_minor_units ELSE 0 END), 0)::text AS posted_forfeit_minor,
                COALESCE(SUM(CASE WHEN account_id = 'SECURITY_DEPOSIT_LIABILITY' AND direction = 'DEBIT' THEN amount_minor_units ELSE 0 END), 0)::text AS posted_liability_debit_minor
           FROM public.ledger_entries
          WHERE library_id = $1::uuid AND source_type = 'SECURITY_DEPOSIT' AND source_id = $2::uuid`,
        [libraryId, settled.security_deposit_id],
      )) as Array<{ posted_forfeit_minor: string; posted_liability_debit_minor: string }>;
      const alreadyForfeited = BigInt(depPostedRows[0]?.posted_forfeit_minor ?? '0');
      const alreadyDebitedLiab = BigInt(depPostedRows[0]?.posted_liability_debit_minor ?? '0');

      const updatedDeposits = extractReturningRows(
        await manager.query(
          `UPDATE public.admin_security_deposits
              SET status = 'REFUNDED'::public.admin_security_deposits_status_enum,
                  deduction_amount_minor = GREATEST(COALESCE(deduction_amount_minor, 0), $3::bigint),
                  refunded_date = COALESCE(refunded_date, $4::date),
                  revision = revision + 1,
                  updated_at = CURRENT_TIMESTAMP
            WHERE library_id = $1::uuid AND id = $2::uuid AND status::text = 'HELD' AND deleted_at IS NULL
            RETURNING id::text AS id, deposit_amount_minor::text AS deposit_amount_minor, deduction_amount_minor::text AS deduction_amount_minor`,
          [libraryId, settled.security_deposit_id, String(settled.deduction_amount_minor ?? '0'), entryDate],
        ),
      ) as Array<{ id: string; deposit_amount_minor: string; deduction_amount_minor: string }>;
      if (updatedDeposits.length !== 1) {
        throw new AdminFinanceRefundsConflictException('Security deposit is already refunded or forfeited');
      }
      const depTotal = BigInt(updatedDeposits[0]!.deposit_amount_minor);
      const depDeduct = BigInt(updatedDeposits[0]!.deduction_amount_minor);
      const refundMinor = BigInt(settled.refund_amount_minor);
      const forfeitDelta = depDeduct > alreadyForfeited ? depDeduct - alreadyForfeited : 0n;
      const liabilityRemaining = depTotal > alreadyDebitedLiab ? depTotal - alreadyDebitedLiab : 0n;
      const liabilityToDebit = refundMinor + forfeitDelta <= liabilityRemaining ? refundMinor + forfeitDelta : liabilityRemaining;
      const journalId = randomUUID();
      if (liabilityToDebit > 0n) {
        await manager.query(
          `INSERT INTO public.ledger_entries
             (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $3::uuid, 'REFUND', $4::uuid, $5::date, $6::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $7::bigint, $8)`,
          [randomUUID(), libraryId, settled.branch_id, settled.id, entryDate, journalId, liabilityToDebit.toString(), settled.currency],
        );
      }
      if (forfeitDelta > 0n) {
        await manager.query(
          `INSERT INTO public.ledger_entries
             (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $3::uuid, 'REFUND', $4::uuid, $5::date, $6::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $7::bigint, $8)`,
          [randomUUID(), libraryId, settled.branch_id, settled.id, entryDate, journalId, forfeitDelta.toString(), settled.currency],
        );
      }
      if (refundMinor > 0n) {
        await manager.query(
          `INSERT INTO public.ledger_entries
             (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $3::uuid, 'REFUND', $4::uuid, $5::date, $6::uuid, $7, 'CREDIT', $8::bigint, $9)`,
          [randomUUID(), libraryId, settled.branch_id, settled.id, entryDate, journalId, creditAccount, refundMinor.toString(), settled.currency],
        );
      }
      await manager.query(
        `UPDATE public.manager_alumni_records
            SET deposit_settlement_status = 'REFUNDED'::public.manager_alumni_records_deposit_settlement_status_enum,
                updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid AND deleted_at IS NULL`,
        [libraryId, settled.branch_id, settled.member_id],
      );
    } else if (BigInt(settled.refund_amount_minor) > 0n) {
      const journalId = randomUUID();
      await manager.query(
        `INSERT INTO public.ledger_entries
           (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES
           ($1::uuid, $2::uuid, $3::uuid, 'REFUND', $4::uuid, $5::date, $6::uuid, 'MEMBER_REFUND_EXPENSE', 'DEBIT', $7::bigint, $8),
           ($9::uuid, $2::uuid, $3::uuid, 'REFUND', $4::uuid, $5::date, $6::uuid, $10, 'CREDIT', $7::bigint, $8)`,
        [randomUUID(), libraryId, settled.branch_id, settled.id, entryDate, journalId, String(settled.refund_amount_minor), settled.currency, randomUUID(), creditAccount],
      );
    }
    if (settled.payment_id && BigInt(settled.refund_amount_minor) > 0n) {
      const sumRefRows = (await manager.query(
        `SELECT COALESCE(SUM(refund_amount_minor), 0)::text AS refunded_minor
           FROM public.admin_refunds
          WHERE library_id = $1::uuid AND branch_id = $3::uuid AND payment_id = $2::uuid
            AND status::text IN ('PROCESSED', 'DISBURSED') AND deleted_at IS NULL`,
        [libraryId, settled.payment_id, settled.branch_id],
      )) as Array<{ refunded_minor: string }>;
      const totalRefMinor = BigInt(sumRefRows[0]?.refunded_minor ?? settled.refund_amount_minor);
      const updatedPay = extractReturningRows(await manager.query(
        `UPDATE public.admin_payments
            SET status = CASE
                  WHEN (amount_minor + COALESCE(late_fee_minor, 0)) <= $3::bigint
                    THEN 'REFUNDED'::public.admin_payments_status_enum
                  ELSE 'PARTIALLY_REFUNDED'::public.admin_payments_status_enum
                END,
                revision = revision + 1,
                updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $4::uuid
            AND status::text IN ('PAID', 'COMPLETED', 'PARTIALLY_REFUNDED')
            AND deleted_at IS NULL
          RETURNING id::text AS id, status::text AS status, coupon_id::text AS coupon_id, period_start::text AS period_start, period_end::text AS period_end`,
        [libraryId, settled.payment_id, totalRefMinor.toString(), settled.branch_id],
      )) as Array<{ id: string; status?: string; coupon_id?: string | null; period_start?: string | null; period_end?: string | null }>;
      if (updatedPay.length !== 1) {
        throw new AdminFinanceRefundsConflictException('Linked payment is already reversed or refunded.');
      }
      const isFullRefund = updatedPay[0]?.status === 'REFUNDED';
      if (isFullRefund && updatedPay[0]?.coupon_id) {
        await manager.query(
          `UPDATE public.admin_coupons SET used_count = GREATEST(0, used_count - 1), revision = revision + 1, updated_at = CURRENT_TIMESTAMP
            WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
          [libraryId, updatedPay[0].coupon_id],
        );
        const origDiscLines = (await manager.query(
          `SELECT account_id, direction, amount_minor_units::text AS amount_minor_units, currency
             FROM public.ledger_entries
            WHERE library_id = $1::uuid AND source_type = 'PAYMENT_DISCOUNT' AND source_id = $2::uuid`,
          [libraryId, settled.payment_id],
        )) as Array<{ account_id: string; direction: string; amount_minor_units: string; currency: string }>;
        if (origDiscLines.length > 0) {
          const revDiscJournalId = randomUUID();
          for (const line of origDiscLines) {
            const revDir = line.direction === 'DEBIT' ? 'CREDIT' : 'DEBIT';
            await manager.query(
              `INSERT INTO public.ledger_entries
                 (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
               VALUES ($1::uuid, $2::uuid, $3::uuid, 'PAYMENT_DISCOUNT_REVERSAL', $4::uuid, $5::date, $6::uuid, $7, $8, $9::bigint, $10)`,
              [randomUUID(), libraryId, settled.branch_id, settled.payment_id, entryDate, revDiscJournalId, line.account_id, revDir, line.amount_minor_units, line.currency],
            );
          }
        }
      }
      // FIN-02: Only cancel the matching active subscription on FULL refund (not partial goodwill refunds).
      if (isFullRefund && updatedPay[0]?.period_start && updatedPay[0]?.period_end) {
        await manager.query(
          `UPDATE public.manager_member_subscriptions
              SET status = 'CANCELLED'::public.manager_member_subscriptions_status_enum,
                  revision = revision + 1,
                  updated_at = CURRENT_TIMESTAMP
            WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
              AND start_date = $4::date AND end_date = $5::date
              AND status::text = 'ACTIVE' AND deleted_at IS NULL`,
          [libraryId, settled.branch_id, settled.member_id, updatedPay[0].period_start.slice(0, 10), updatedPay[0].period_end.slice(0, 10)],
        );
      }
      await manager.query(
        `UPDATE public.admin_members
            SET total_paid_minor = GREATEST(0, total_paid_minor - $3::bigint),
                fee_status = (CASE WHEN COALESCE(due_fee_minor, 0) > 0 THEN 'DUE' ELSE 'PAID' END)::public.admin_members_fee_status_enum,
                revision = revision + 1,
                updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, settled.member_id, String(settled.refund_amount_minor), settled.branch_id],
      );
    } else if (!settled.payment_id && !settled.security_deposit_id && BigInt(settled.refund_amount_minor) > 0n) {
      // FIN-02: Decrement cumulative total_paid_minor on standalone refunds while preserving due_fee_minor.
      await manager.query(
        `UPDATE public.admin_members
            SET total_paid_minor = GREATEST(0, total_paid_minor - $3::bigint),
                fee_status = (CASE WHEN COALESCE(due_fee_minor, 0) > 0 THEN 'DUE' ELSE 'PAID' END)::public.admin_members_fee_status_enum,
                revision = revision + 1,
                updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND branch_id = $4::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, settled.member_id, String(settled.refund_amount_minor), settled.branch_id],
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
