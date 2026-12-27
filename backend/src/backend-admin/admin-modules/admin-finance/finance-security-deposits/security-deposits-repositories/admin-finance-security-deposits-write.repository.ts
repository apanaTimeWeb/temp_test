// RESPONSIBILITY: Parameterized write SQL queries for deposits, balanced ledger entries, audit_logs, and outbox_events.
// FLOW: AdminFinanceSecurityDepositsRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import {
  ADMIN_FINANCE_DEPOSIT_COLLECT_LEDGER_ACCOUNT,
  ADMIN_FINANCE_DEPOSIT_COLLECT_MODE_ALIASES,
  ADMIN_FINANCE_DEPOSIT_REFUND_LEDGER_ACCOUNT,
  ADMIN_FINANCE_SECURITY_DEPOSITS_EVENT_SCHEMA_VERSION,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-constants/admin-finance-security-deposits.constants.js';
import { AdminFinanceDepositsTransactionFailedException } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-exceptions/admin-finance-security-deposits.exceptions.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { mapDepositRow } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminFinanceSecurityDepositDomain } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-domain/admin-finance-security-deposits.domain.js';
import type {
  DepositAuditLogInput,
  DepositCreateInput,
  DepositOutboxEventInput,
  DepositSettleInput,
  DepositSqlRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-types/admin-finance-security-deposits.types.js';

const RETURNING_DEPOSIT_COLS = `
  id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
  (SELECT b.name FROM public.branches b WHERE b.id = public.admin_security_deposits.branch_id AND b.library_id = public.admin_security_deposits.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
  member_id::text AS member_id,
  (SELECT m.name FROM public.admin_members m WHERE m.id = public.admin_security_deposits.member_id AND m.library_id = public.admin_security_deposits.library_id AND m.deleted_at IS NULL LIMIT 1) AS student_name,
  (SELECT m.member_code FROM public.admin_members m WHERE m.id = public.admin_security_deposits.member_id AND m.library_id = public.admin_security_deposits.library_id AND m.deleted_at IS NULL LIMIT 1) AS smart_id,
  (SELECT m.phone FROM public.admin_members m WHERE m.id = public.admin_security_deposits.member_id AND m.library_id = public.admin_security_deposits.library_id AND m.deleted_at IS NULL LIMIT 1) AS student_phone,
  deposit_amount_minor::text AS deposit_amount_minor, deduction_amount_minor::text AS deduction_amount_minor,
  currency, mode, deduction_reason, collected_by, collected_date::text AS collected_date, refunded_date::text AS refunded_date, seat_code,
  status::text AS status, created_at`;

export async function insertDepositAndLedger(
  manager: EntityManager,
  input: DepositCreateInput,
): Promise<AdminFinanceSecurityDepositDomain> {
  const normalizedMode = ADMIN_FINANCE_DEPOSIT_COLLECT_MODE_ALIASES[(input.mode ?? 'CASH').trim().toUpperCase()] ?? 'CASH';
  const debitAccount = ADMIN_FINANCE_DEPOSIT_COLLECT_LEDGER_ACCOUNT[normalizedMode] ?? 'CASH_RECEIPTS';
  const rows = extractReturningRows(await manager.query(
    `INSERT INTO public.admin_security_deposits (id, library_id, branch_id, member_id, deposit_amount_minor, deduction_amount_minor, currency, collected_by, collected_date, seat_code, status, revision, mode)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, 0, $6, $7, $8::date, $9, 'HELD'::public.admin_security_deposits_status_enum, 0, $10) RETURNING ${RETURNING_DEPOSIT_COLS}`,
    [randomUUID(), input.libraryId, input.branchId, input.memberId, String(input.depositAmountMinor), input.currency, input.collectedBy, input.collectedDate, input.seatCode, normalizedMode],
  )) as DepositSqlRow[];
  if (!rows[0]) throw new AdminFinanceDepositsTransactionFailedException();
  if (BigInt(input.depositAmountMinor) > 0n) {
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
         ($1::uuid, $2::uuid, $7::uuid, 'SECURITY_DEPOSIT', $8::uuid, $9::date, $3::uuid, $10, 'DEBIT', $4::bigint, $5),
         ($6::uuid, $2::uuid, $7::uuid, 'SECURITY_DEPOSIT', $8::uuid, $9::date, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), input.libraryId, journalId, String(input.depositAmountMinor), input.currency, randomUUID(), input.branchId, rows[0].id, input.collectedDate, debitAccount],
    );
  }
  return mapDepositRow(rows[0]);
}

async function resolveRefundActorName(manager: EntityManager, libraryId: string, actorId?: string, processedBy?: string): Promise<string> {
  const direct = processedBy?.trim();
  if (direct) return direct.slice(0, 120);
  const raw = actorId?.trim() ?? '';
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

export async function settleDepositAndLedger(
  manager: EntityManager,
  libraryId: string,
  depositId: string,
  input: DepositSettleInput & { readonly actorId?: string; readonly processedBy?: string },
  branchId?: string,
): Promise<AdminFinanceSecurityDepositDomain | null> {
  const isFinal = input.status === 'REFUNDED' || input.status === 'FORFEITED';
  const deltaParam = input.deductionDeltaMinor !== undefined && input.deductionDeltaMinor !== null
    ? String(input.deductionDeltaMinor)
    : null;
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_security_deposits
          SET status = $3::public.admin_security_deposits_status_enum,
              deduction_amount_minor = CASE
                WHEN $8::bigint IS NOT NULL THEN COALESCE(deduction_amount_minor, 0) + $8::bigint
                ELSE $4::bigint
              END,
              deduction_reason = CASE
                WHEN $5::text IS NULL OR BTRIM($5::text) = '' THEN deduction_reason
                WHEN deduction_reason IS NULL OR BTRIM(deduction_reason) = '' THEN LEFT(BTRIM($5::text), 255)
                WHEN LOWER(BTRIM(deduction_reason)) = LOWER(BTRIM($5::text)) THEN deduction_reason
                WHEN $9::boolean = true AND POSITION(LOWER(BTRIM($5::text)) IN LOWER(deduction_reason)) = 0
                  THEN LEFT(BTRIM(deduction_reason) || '; ' || BTRIM($5::text), 255)
                WHEN $9::boolean = true THEN deduction_reason
                ELSE LEFT(BTRIM($5::text), 255)
              END,
              refunded_date = CASE
                WHEN $3::text = 'REFUNDED' THEN COALESCE(
                  $6::date,
                  (SELECT (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'UTC'))::date
                     FROM public.libraries l
                    WHERE l.id = $1::uuid AND l.deleted_at IS NULL
                    LIMIT 1),
                  CURRENT_DATE
                )
                ELSE refunded_date
              END,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($7::uuid IS NULL OR branch_id = $7::uuid)
          AND status::text = 'HELD' AND deleted_at IS NULL
          AND (
            CASE
              WHEN $8::bigint IS NOT NULL THEN COALESCE(deduction_amount_minor, 0) + $8::bigint
              ELSE $4::bigint
            END
          ) <= deposit_amount_minor
        RETURNING ${RETURNING_DEPOSIT_COLS}`,
      [
        libraryId,
        depositId,
        input.status,
        String(input.deductionAmountMinor),
        input.deductionReason,
        input.refundedDate,
        branchId ?? null,
        deltaParam,
        Boolean(input.appendDeductionReason),
      ],
    ),
  ) as DepositSqlRow[];
  if (!rows[0]) return null;
  const settled = rows[0];
  const totalMinor = BigInt(settled.deposit_amount_minor);
  const deductionMinor = BigInt(settled.deduction_amount_minor);
  const now = new Date();
  const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const entryDate = input.refundedDate ?? (typeof settled.refunded_date === 'string' ? settled.refunded_date.slice(0, 10) : settled.refunded_date instanceof Date ? `${settled.refunded_date.getFullYear()}-${String(settled.refunded_date.getMonth() + 1).padStart(2, '0')}-${String(settled.refunded_date.getDate()).padStart(2, '0')}` : localToday);
  if (isFinal && totalMinor > 0n) {
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $4::bigint, $5)`,
      [randomUUID(), libraryId, journalId, totalMinor.toString(), settled.currency, settled.branch_id, settled.id, entryDate],
    );
    if (input.status === 'FORFEITED') {
      await manager.query(
        `INSERT INTO public.ledger_entries
           (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, journalId, totalMinor.toString(), settled.currency, settled.branch_id, settled.id, entryDate],
      );
    } else {
      const netRefund = totalMinor > deductionMinor ? totalMinor - deductionMinor : 0n;
      if (netRefund > 0n) {
        const creditAccount = ADMIN_FINANCE_DEPOSIT_REFUND_LEDGER_ACCOUNT[(input.refundMode ?? 'CASH').trim().toUpperCase()] ?? 'CASH_RECEIPTS';
        const processedByName = await resolveRefundActorName(manager, libraryId, input.actorId, input.processedBy);
        await manager.query(
          `INSERT INTO public.ledger_entries
             (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $7::uuid, 'SECURITY_DEPOSIT', $8::uuid, $9::date, $3::uuid, $4, 'CREDIT', $5::bigint, $6)`,
          [randomUUID(), libraryId, journalId, creditAccount, netRefund.toString(), settled.currency, settled.branch_id, settled.id, entryDate],
        );
        await manager.query(
          `INSERT INTO public.admin_refunds (
             id, library_id, branch_id, member_id, security_deposit_id, deposit_held_minor, deduction_amount_minor,
             refund_amount_minor, currency, payment_method, transaction_utr, processed_date, reason, processed_by, status
           ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::bigint, $7::bigint, $8::bigint, $9, $10, $11, $12::date, $13, $14, 'PROCESSED'::public.admin_refunds_status_enum)`,
          [randomUUID(), libraryId, settled.branch_id, settled.member_id, settled.id, totalMinor.toString(), deductionMinor.toString(), netRefund.toString(), settled.currency, (input.refundMode ?? 'CASH').trim().toUpperCase(), input.transactionRef ?? null, entryDate, settled.deduction_reason ?? input.deductionReason ?? 'Security deposit refund', processedByName],
        );
      }
      if (deductionMinor > 0n) {
        await manager.query(
          `INSERT INTO public.ledger_entries
             (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $6::uuid, 'SECURITY_DEPOSIT', $7::uuid, $8::date, $3::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $4::bigint, $5)`,
          [randomUUID(), libraryId, journalId, deductionMinor.toString(), settled.currency, settled.branch_id, settled.id, entryDate],
        );
      }
    }
    await manager.query(
      `UPDATE public.manager_alumni_records
          SET deposit_settlement_status = $4::public.manager_alumni_records_deposit_settlement_status_enum,
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND deleted_at IS NULL`,
      [libraryId, settled.branch_id, settled.member_id, input.status === 'FORFEITED' ? 'SETTLED' : 'REFUNDED'],
    );
  }
  return mapDepositRow(settled);
}

export async function insertDepositAuditLog(manager: EntityManager, input: DepositAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_security_deposit', $6, $7::uuid, $8::jsonb, $9::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertDepositOutboxEvent(manager: EntityManager, input: DepositOutboxEventInput): Promise<void> {
  const eventId = randomUUID();
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::integer, NOW(), 0, 'PENDING')`,
    [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_FINANCE_SECURITY_DEPOSITS_EVENT_SCHEMA_VERSION],
  );
}
