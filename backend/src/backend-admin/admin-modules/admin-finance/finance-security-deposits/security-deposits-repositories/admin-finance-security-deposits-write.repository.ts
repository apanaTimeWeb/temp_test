// RESPONSIBILITY: Parameterized write SQL queries for deposits, balanced ledger entries, audit_logs, and outbox_events.
// FLOW: AdminFinanceSecurityDepositsRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { ADMIN_FINANCE_SECURITY_DEPOSITS_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-constants/admin-finance-security-deposits.constants.js';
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
  currency, deduction_reason, collected_by, collected_date, refunded_date, seat_code,
  status::text AS status, created_at`;

export async function insertDepositAndLedger(
  manager: EntityManager,
  input: DepositCreateInput,
): Promise<AdminFinanceSecurityDepositDomain> {
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_security_deposits
         (id, library_id, branch_id, member_id, deposit_amount_minor, deduction_amount_minor,
          currency, collected_by, collected_date, seat_code, status, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, 0, $6, $7, $8::date, $9,
               'HELD'::public.admin_security_deposits_status_enum, 0)
       RETURNING ${RETURNING_DEPOSIT_COLS}`,
      [
        randomUUID(),
        input.libraryId,
        input.branchId,
        input.memberId,
        String(input.depositAmountMinor),
        input.currency,
        input.collectedBy,
        input.collectedDate,
        input.seatCode,
      ],
    ),
  ) as DepositSqlRow[];
  if (!rows[0]) throw new AdminFinanceDepositsTransactionFailedException();
  if (BigInt(input.depositAmountMinor) > 0n) {
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES
         ($1::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'DEBIT', $4::bigint, $5),
         ($6::uuid, $2::uuid, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'CREDIT', $4::bigint, $5)`,
      [randomUUID(), input.libraryId, journalId, String(input.depositAmountMinor), input.currency, randomUUID()],
    );
  }
  return mapDepositRow(rows[0]);
}

export async function settleDepositAndLedger(
  manager: EntityManager,
  libraryId: string,
  depositId: string,
  input: DepositSettleInput,
  branchId?: string,
): Promise<AdminFinanceSecurityDepositDomain | null> {
  const isFinal = input.status === 'REFUNDED' || input.status === 'FORFEITED';
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_security_deposits
          SET status = $3::public.admin_security_deposits_status_enum,
              deduction_amount_minor = $4::bigint,
              deduction_reason = COALESCE($5, deduction_reason),
              refunded_date = CASE
                WHEN $8 THEN COALESCE(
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
          AND $4::bigint <= deposit_amount_minor
        RETURNING ${RETURNING_DEPOSIT_COLS}`,
      [libraryId, depositId, input.status, String(input.deductionAmountMinor), input.deductionReason, input.refundedDate, branchId ?? null, isFinal],
    ),
  ) as DepositSqlRow[];
  if (!rows[0]) return null;
  const settled = rows[0];
  const totalMinor = BigInt(settled.deposit_amount_minor);
  const deductionMinor = BigInt(settled.deduction_amount_minor);
  if (isFinal && totalMinor > 0n) {
    const journalId = randomUUID();
    await manager.query(
      `INSERT INTO public.ledger_entries
         (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
       VALUES ($1::uuid, $2::uuid, $3::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $4::bigint, $5)`,
      [randomUUID(), libraryId, journalId, totalMinor.toString(), settled.currency],
    );
    if (input.status === 'FORFEITED') {
      await manager.query(
        `INSERT INTO public.ledger_entries
           (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES ($1::uuid, $2::uuid, $3::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, journalId, totalMinor.toString(), settled.currency],
      );
    } else {
      const netRefund = totalMinor > deductionMinor ? totalMinor - deductionMinor : 0n;
      if (netRefund > 0n) {
        await manager.query(
          `INSERT INTO public.ledger_entries
             (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'CREDIT', $4::bigint, $5)`,
          [randomUUID(), libraryId, journalId, netRefund.toString(), settled.currency],
        );
      }
      if (deductionMinor > 0n) {
        await manager.query(
          `INSERT INTO public.ledger_entries
             (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $3::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $4::bigint, $5)`,
          [randomUUID(), libraryId, journalId, deductionMinor.toString(), settled.currency],
        );
      }
    }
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
