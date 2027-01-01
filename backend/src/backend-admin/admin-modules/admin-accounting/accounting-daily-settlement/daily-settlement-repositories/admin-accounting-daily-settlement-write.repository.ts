// RESPONSIBILITY: Concern-split write repository for TENANT_DB admin_daily_settlements, audit_logs, and outbox_events (Rule 7, Rule 8A.1, Rule 30, Rule 41).
// FLOW: AdminAccountingDailySettlementService -> AdminAccountingDailySettlementWriteRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ADMIN_ACCOUNTING_SETTLEMENT_OUTBOX_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';
import {
  AdminAccountingSettlementConflictException,
  AdminAccountingSettlementTransactionFailedException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-exceptions/admin-accounting-daily-settlement.exceptions.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { mapSettlementRow } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-mappers/admin-accounting-daily-settlement-row.mapper.js';
import { AdminDailySettlementStatus } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-record.entity.js';

import type { EntityManager } from 'typeorm';
import type { AdminAccountingDailySettlementDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';
import type {
  CreateSettlementInput,
  SettlementAuditLogInput,
  SettlementOutboxEventInput,
  SettlementRow,
  VerifySettlementInput,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-types/admin-accounting-daily-settlement.types.js';

const RETURNING_COLUMNS = `id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
  COALESCE((
    SELECT b.name
    FROM public.branches b
    WHERE b.id = public.admin_daily_settlements.branch_id
      AND b.library_id = public.admin_daily_settlements.library_id
      AND b.deleted_at IS NULL
    LIMIT 1
  ), '') AS branch_name,
  settlement_date::text AS settlement_date, shift_name, manager_id::text AS manager_id, manager_name,
  opening_cash_minor::text AS opening_cash_minor, cash_collected_minor::text AS cash_collected_minor,
  upi_collected_minor::text AS upi_collected_minor,
  COALESCE(card_collected_minor, 0)::text AS card_collected_minor,
  COALESCE(bank_collected_minor, 0)::text AS bank_collected_minor,
  expenses_paid_minor::text AS expenses_paid_minor,
  expected_closing_cash_minor::text AS expected_closing_cash_minor,
  actual_handover_cash_minor::text AS actual_handover_cash_minor,
  COALESCE(retained_float_minor, 0)::text AS retained_float_minor,
  difference_minor::text AS difference_minor,
  currency, bank_deposit_slip_url, bank_reference_number, manager_notes, admin_notes,
  status, discrepancy_reason, resolution_action, approved_by, approved_at, created_at`;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function applySalaryShortageDeduction(
  manager: EntityManager,
  settlement: AdminAccountingDailySettlementDomain,
  shortageMinor: string,
): Promise<void> {
  if (!settlement.managerId || !UUID_RE.test(settlement.managerId)) {
    throw new AdminAccountingSettlementConflictException('Cannot apply DEDUCT_SALARY: settlement has no linked staff manager ID.');
  }
  const staffRows = (await manager.query(
    `SELECT id::text AS id, COALESCE(base_salary_minor, 0)::text AS base_salary_minor, currency
       FROM public.admin_staff
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
        AND (id = $3::uuid OR master_user_id = $3::uuid)
      LIMIT 1`,
    [settlement.libraryId, settlement.branchId, settlement.managerId],
  )) as Array<{ id: string; base_salary_minor: string; currency: string }>;
  const staff = staffRows[0];
  if (!staff) {
    throw new AdminAccountingSettlementConflictException('Cannot apply DEDUCT_SALARY: matching active staff record not found in this branch.');
  }
  // FIN-06: Block salary deduction on currency mismatch between staff record and settlement.
  const staffCurrency = (staff.currency || settlement.currency).trim().toUpperCase();
  const settlementCurrency = settlement.currency.trim().toUpperCase();
  if (staffCurrency !== settlementCurrency) {
    throw new AdminAccountingSettlementConflictException(`Cannot apply DEDUCT_SALARY: staff currency (${staffCurrency}) does not match settlement currency (${settlementCurrency}).`);
  }

  const payrollMonth = settlement.settlementDate.slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(payrollMonth)) {
    throw new AdminAccountingSettlementConflictException('Cannot apply DEDUCT_SALARY: invalid settlement date for payroll month.');
  }

  const deduct = BigInt(shortageMinor);
  const existingPayrolls = (await manager.query(
    `SELECT id::text AS id, status::text AS status, COALESCE(net_amount_minor, 0)::text AS net_amount_minor
       FROM public.admin_staff_payrolls
      WHERE library_id = $1::uuid AND staff_id = $2::uuid AND payroll_month = $3 AND deleted_at IS NULL
      LIMIT 1 FOR UPDATE`,
    [settlement.libraryId, staff.id, payrollMonth],
  )) as Array<{ id: string; status: string; net_amount_minor: string }>;
  const existingPayroll = existingPayrolls[0];
  if (existingPayroll && !['PENDING', 'ON_HOLD'].includes(String(existingPayroll.status).toUpperCase())) {
    throw new AdminAccountingSettlementConflictException(`Cannot apply DEDUCT_SALARY: ${payrollMonth} payroll is already ${existingPayroll.status}. Adjust the next month's payroll or waive explicitly.`);
  }
  if (existingPayroll) {
    const netNow = BigInt(existingPayroll.net_amount_minor || '0');
    if (deduct > netNow) {
      throw new AdminAccountingSettlementConflictException('Cannot apply DEDUCT_SALARY: shortage exceeds remaining net salary on the current pending payroll.');
    }
    const updated = extractReturningRows<{ id: string }>(
      await manager.query(
        `UPDATE public.admin_staff_payrolls
            SET deductions_minor = deductions_minor + $4::bigint,
                net_amount_minor = GREATEST(0, net_amount_minor - $4::bigint),
                revision = revision + 1,
                updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND branch_id = $5::uuid AND staff_id = $2::uuid AND payroll_month = $3
            AND status::text IN ('PENDING', 'ON_HOLD') AND deleted_at IS NULL
          RETURNING id::text AS id`,
        [settlement.libraryId, staff.id, payrollMonth, shortageMinor, settlement.branchId],
      ),
    );
    if (!updated[0]) {
      throw new AdminAccountingSettlementConflictException('Cannot apply DEDUCT_SALARY: payroll could not be updated concurrently.');
    }
    return;
  }

  const gross = BigInt(staff.base_salary_minor || '0');
  if (deduct > gross) {
    throw new AdminAccountingSettlementConflictException('Cannot apply DEDUCT_SALARY: shortage exceeds staff base salary.');
  }
  const net = gross - deduct;
  const inserted = extractReturningRows<{ id: string }>(
    await manager.query(
      `INSERT INTO public.admin_staff_payrolls
         (id, library_id, branch_id, staff_id, payroll_month, gross_amount_minor, allowances_minor, deductions_minor,
          advance_salary_deduction_minor, net_amount_minor, currency, status, revision)
       VALUES
         ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6::bigint, 0, $7::bigint, 0, $8::bigint, $9, 'PENDING'::public.admin_staff_payrolls_status_enum, 0)
       ON CONFLICT (library_id, staff_id, payroll_month) WHERE deleted_at IS NULL DO NOTHING
       RETURNING id::text AS id`,
      [randomUUID(), settlement.libraryId, settlement.branchId, staff.id, payrollMonth, gross.toString(), deduct.toString(), net.toString(), staffCurrency],
    ),
  );
  // FIN-06: Fail loudly on concurrent payroll creation conflict instead of silently losing the shortage deduction.
  if (!inserted[0]) {
    throw new AdminAccountingSettlementConflictException('Cannot apply DEDUCT_SALARY: concurrent payroll record already exists for this month; retry approval.');
  }
}

@Injectable()
export class AdminAccountingDailySettlementWriteRepository {
  /**
   * [Scope: TENANT_DB] Creates a daily cash settlement with server-side BigInt math and auto-flags discrepancy when difference !== 0n.
   */
  async createSettlement(
    manager: EntityManager,
    input: CreateSettlementInput,
  ): Promise<AdminAccountingDailySettlementDomain> {
    await manager.query(`SELECT pg_advisory_xact_lock(hashtext($1 || ':' || $2 || ':' || $3 || ':' || LOWER($4)))`, [input.libraryId, input.branchId, input.settlementDate, input.shiftName]);
    const dup = (await manager.query(`SELECT id::text AS id FROM public.admin_daily_settlements WHERE library_id = $1::uuid AND branch_id = $2::uuid AND settlement_date = $3::date AND LOWER(shift_name) = LOWER($4) AND deleted_at IS NULL LIMIT 1`, [input.libraryId, input.branchId, input.settlementDate, input.shiftName])) as Array<{ id: string }>;
    if (dup[0]) throw new AdminAccountingSettlementConflictException();
    const expectedClosing = BigInt(input.openingCashMinor) + BigInt(input.cashCollectedMinor) - BigInt(input.expensesPaidMinor);
    const retainedFloat = BigInt(input.retainedFloatMinor ?? 0);
    const difference = (BigInt(input.actualHandoverCashMinor) + retainedFloat) - expectedClosing;
    const status = difference === 0n ? AdminDailySettlementStatus.PENDING_APPROVAL : AdminDailySettlementStatus.DISCREPANCY_FLAGGED;
    const rows = extractReturningRows<SettlementRow>(
      await manager.query(
        `INSERT INTO public.admin_daily_settlements
          (id, library_id, branch_id, settlement_date, shift_name, manager_id, manager_name, opening_cash_minor,
           cash_collected_minor, upi_collected_minor, expenses_paid_minor, expected_closing_cash_minor,
           actual_handover_cash_minor, difference_minor, currency, bank_deposit_slip_url, bank_reference_number,
           manager_notes, status, revision, retained_float_minor, card_collected_minor, bank_collected_minor)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::date, $5, $6::uuid, $7, $8::bigint,
                 $9::bigint, $10::bigint, $11::bigint, $12::bigint,
                 $13::bigint, $14::bigint, $15, $16, $17, $18, $19, 0, $20::bigint, $21::bigint, $22::bigint)
         RETURNING ${RETURNING_COLUMNS}`,
        [
          randomUUID(), input.libraryId, input.branchId, input.settlementDate, input.shiftName,
          input.managerId, input.managerName, String(input.openingCashMinor),
          String(input.cashCollectedMinor), String(input.upiCollectedMinor), String(input.expensesPaidMinor),
          String(expectedClosing), String(input.actualHandoverCashMinor), String(difference),
          input.currency, input.bankDepositSlipUrl, input.bankReferenceNumber, input.managerNotes, status,
          retainedFloat.toString(), String(input.cardCollectedMinor ?? 0), String(input.bankCollectedMinor ?? 0),
        ],
      ),
    );
    if (!rows[0]) throw new AdminAccountingSettlementTransactionFailedException();
    return mapSettlementRow(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Verifies and approves or flags a non-approved settlement record inside a tenant-scoped UPDATE.
   */
  async verifySettlement(
    manager: EntityManager,
    libraryId: string,
    settlementId: string,
    input: VerifySettlementInput,
    branchId?: string,
  ): Promise<AdminAccountingDailySettlementDomain | null> {
    const hasVerifiedCash = typeof input.verifiedCashAmount === 'number' && Number.isSafeInteger(input.verifiedCashAmount) && input.verifiedCashAmount >= 0;
    const verifiedCashMinor = hasVerifiedCash ? input.verifiedCashAmount! : null;
    const rows = extractReturningRows<SettlementRow>(
      await manager.query(
        `UPDATE public.admin_daily_settlements
         SET status = $3,
             resolution_action = COALESCE($4, resolution_action),
             approved_by = CASE WHEN $10::text = 'APPROVED' THEN $5 ELSE approved_by END,
             approved_at = CASE WHEN $10::text = 'APPROVED' THEN clock_timestamp() ELSE approved_at END,
             admin_notes = COALESCE($6, admin_notes),
             discrepancy_reason = CASE WHEN $10::text = 'APPROVED' THEN NULL ELSE COALESCE($8, discrepancy_reason) END,
             actual_handover_cash_minor = COALESCE($9::bigint, actual_handover_cash_minor),
             difference_minor = CASE
               WHEN $9::bigint IS NOT NULL THEN (($9::bigint + COALESCE(retained_float_minor, 0)) - expected_closing_cash_minor)
               ELSE difference_minor
             END,
             revision = revision + 1,
             updated_at = CURRENT_TIMESTAMP
         WHERE library_id = $1::uuid
           AND id = $2::uuid
           AND ($7::uuid IS NULL OR branch_id = $7::uuid)
           AND status NOT IN ('APPROVED', 'REJECTED')
           AND deleted_at IS NULL
         RETURNING ${RETURNING_COLUMNS}`,
        [
          libraryId,
          settlementId,
          input.status,
          input.resolutionAction,
          input.approvedBy,
          input.adminNotes,
          branchId ?? null,
          input.discrepancyReason ?? null,
          verifiedCashMinor,
          input.status,
        ],
      ),
    );
    if (!rows[0]) return null;
    const mapped = mapSettlementRow(rows[0]);
    if (input.status === 'APPROVED') {
      const diff = BigInt(rows[0].difference_minor);
      if (diff !== 0n) {
        const absMinor = (diff < 0n ? -diff : diff).toString();
        const [debitAcc, creditAcc] = diff < 0n ? ['CASH_SHORTAGE_EXPENSE', 'CASH_RECEIPTS'] : ['CASH_RECEIPTS', 'CASH_OVERAGE_INCOME'];
        await manager.query(
          `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
           VALUES ($1::uuid, $2::uuid, $9::uuid, 'DAILY_SETTLEMENT', $10::uuid, $11::date, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
                  ($7::uuid, $2::uuid, $9::uuid, 'DAILY_SETTLEMENT', $10::uuid, $11::date, $3::uuid, $8, 'CREDIT', $5::bigint, $6)`,
          [randomUUID(), libraryId, randomUUID(), debitAcc, absMinor, rows[0].currency, randomUUID(), creditAcc, mapped.branchId, mapped.id, mapped.settlementDate],
        );
        if (diff < 0n && mapped.resolutionAction === 'DEDUCT_SALARY') {
          await applySalaryShortageDeduction(manager, mapped, absMinor);
        }
      }
    }
    return mapped;
  }

  /**
   * [Scope: TENANT_DB] Inserts a redacted immutable audit log row inside the active DB transaction (Rule 30).
   */
  async insertAuditLog(manager: EntityManager, input: SettlementAuditLogInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id,
         request_id, library_id, old_value, new_value, detail)
       VALUES ($1::uuid, $2::uuid, $3, $4, clock_timestamp(), 'SUCCESS', 'admin_daily_settlements', $5::text,
               $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10)`,
      [
        randomUUID(),
        input.actorId,
        input.actorRole,
        input.operation,
        input.resourceId,
        input.requestId,
        input.libraryId,
        input.oldValue ? JSON.stringify(input.oldValue) : null,
        input.newValue ? JSON.stringify(input.newValue) : null,
        input.detail,
      ],
    );
  }

  /**
   * [Scope: TENANT_DB] Inserts a durable versioned outbox event atomically with the settlement mutation (Rule 8A.1).
   */
  async insertOutboxEvent(manager: EntityManager, input: SettlementOutboxEventInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, clock_timestamp(), 0, 'PENDING')`,
      [randomUUID(), input.eventId, input.eventType, input.aggregateId, JSON.stringify(input.payload), ADMIN_ACCOUNTING_SETTLEMENT_OUTBOX_SCHEMA_VERSION],
    );
  }
}
