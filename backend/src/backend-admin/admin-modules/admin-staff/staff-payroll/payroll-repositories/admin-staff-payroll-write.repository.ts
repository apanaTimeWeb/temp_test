// RESPONSIBILITY: Concern-split write repository for staff payroll creation, disbursal, double-entry ledger, audit logs & outbox events.
// FLOW: AdminStaffPayrollService -> AdminStaffPayrollWriteRepository -> PostgreSQL (TENANT_DB)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY,
  ADMIN_STAFF_PAYROLL_OUTBOX_SCHEMA_VERSION,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-constants/admin-staff-payroll.constants.js';
import {
  type AdminStaffPayrollSqlRow,
  mapAdminPayrollRowToDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-mappers/admin-staff-payroll.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminStaffPayrollDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';
import type {
  CreatePayrollInput,
  PayrollAuditLogEntry,
  PayrollOutboxEventEntry,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-types/admin-staff-payroll.types.js';

const PAYROLL_RETURNING = `id, library_id, branch_id, staff_id, payroll_month,
  gross_amount_minor, allowances_minor, deductions_minor, advance_salary_deduction_minor,
  net_amount_minor, currency, status::text AS status, payment_method, transaction_ref,
  attendance_stats, disbursed_at, revision, created_at, updated_at`;

@Injectable()
export class AdminStaffPayrollWriteRepository {
  /** Inserts a new PENDING monthly staff payroll row. */
  async createPayroll(manager: EntityManager, input: CreatePayrollInput): Promise<AdminStaffPayrollDomain> {
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_staff_payrolls (
        library_id, branch_id, staff_id, payroll_month,
        gross_amount_minor, allowances_minor, deductions_minor, advance_salary_deduction_minor, net_amount_minor,
        currency, status, attendance_stats, created_by
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4,
        $5::bigint, $6::bigint, $7::bigint, $8::bigint, $9::bigint,
        $10, 'PENDING'::public.admin_staff_payrolls_status_enum, $11::jsonb, $12::uuid
      ) RETURNING ${PAYROLL_RETURNING}`,
      [
        input.libraryId, input.branchId, input.staffId, input.payrollMonth,
        input.grossAmountMinor, input.allowancesMinor, input.deductionsMinor,
        input.advanceSalaryDeductionMinor, input.netAmountMinor, input.currency,
        input.attendanceStats ? JSON.stringify(input.attendanceStats) : null,
        input.createdBy ?? null,
      ],
    )) as AdminStaffPayrollSqlRow[];
    return mapAdminPayrollRowToDomain(rows[0]!);
  }

  /** Marks a PENDING payroll row DISBURSED and returns the updated domain row or null if raced. */
  async markDisbursed(
    manager: EntityManager,
    libraryId: string,
    payrollId: string,
    paymentMethod: string,
    transactionRef: string | null,
    branchId?: string,
  ): Promise<AdminStaffPayrollDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_staff_payrolls
          SET status = 'DISBURSED'::public.admin_staff_payrolls_status_enum,
              payment_method = $3,
              transaction_ref = $4,
              disbursed_at = NOW(),
              updated_at = NOW(),
              revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($5::uuid IS NULL OR branch_id = $5::uuid)
          AND status = 'PENDING'::public.admin_staff_payrolls_status_enum
          AND deleted_at IS NULL
        RETURNING ${PAYROLL_RETURNING}`,
      [libraryId, payrollId, paymentMethod, transactionRef, branchId ?? null],
    )) as AdminStaffPayrollSqlRow[];
    return rows[0] ? mapAdminPayrollRowToDomain(rows[0]) : null;
  }

  /** Updates amounts on a PENDING payroll entry and increments revision. */
  async updatePendingAmounts(
    manager: EntityManager,
    libraryId: string,
    payrollId: string,
    amounts: {
      grossAmountMinor: string;
      allowancesMinor: string;
      deductionsMinor: string;
      advanceSalaryDeductionMinor: string;
      netAmountMinor: string;
    },
    branchId?: string,
  ): Promise<AdminStaffPayrollDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_staff_payrolls
          SET gross_amount_minor = $3::bigint,
              allowances_minor = $4::bigint,
              deductions_minor = $5::bigint,
              advance_salary_deduction_minor = $6::bigint,
              net_amount_minor = $7::bigint,
              updated_at = NOW(),
              revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($8::uuid IS NULL OR branch_id = $8::uuid)
          AND status = 'PENDING'::public.admin_staff_payrolls_status_enum
          AND deleted_at IS NULL
        RETURNING ${PAYROLL_RETURNING}`,
      [
        libraryId,
        payrollId,
        amounts.grossAmountMinor,
        amounts.allowancesMinor,
        amounts.deductionsMinor,
        amounts.advanceSalaryDeductionMinor,
        amounts.netAmountMinor,
        branchId ?? null,
      ],
    )) as AdminStaffPayrollSqlRow[];
    return rows[0] ? mapAdminPayrollRowToDomain(rows[0]) : null;
  }

  /** Transitions a payroll row strictly between PENDING and ON_HOLD, incrementing revision. */
  async updateStatus(
    manager: EntityManager,
    libraryId: string,
    payrollId: string,
    fromStatus: 'PENDING' | 'ON_HOLD',
    toStatus: 'PENDING' | 'ON_HOLD',
    branchId?: string,
  ): Promise<AdminStaffPayrollDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_staff_payrolls
          SET status = $3::public.admin_staff_payrolls_status_enum,
              updated_at = NOW(),
              revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($5::uuid IS NULL OR branch_id = $5::uuid)
          AND status = $4::public.admin_staff_payrolls_status_enum
          AND deleted_at IS NULL
        RETURNING ${PAYROLL_RETURNING}`,
      [libraryId, payrollId, toStatus, fromStatus, branchId ?? null],
    )) as AdminStaffPayrollSqlRow[];
    return rows[0] ? mapAdminPayrollRowToDomain(rows[0]) : null;
  }

  /** Appends an immutable balanced double-entry journal to public.ledger_entries with channel-accurate credit account and metadata. */
  async writeDoubleEntryLedger(
    manager: EntityManager,
    libraryId: string,
    netMinor: bigint,
    currency: string,
    paymentMethod?: string,
    meta?: { branchId?: string | null; sourceId?: string | null; entryDate?: string | null },
  ): Promise<string | null> {
    if (netMinor <= 0n) return null;
    const journalId = randomUUID();
    const pm = (paymentMethod ?? 'CASH').trim().toUpperCase();
    const creditAccount = pm.includes('UPI')
      ? 'UPI_CLEARING'
      : (pm.includes('BANK') || pm.includes('NEFT') || pm.includes('IMPS') || pm.includes('RTGS'))
        ? 'BANK_SETTLEMENT'
        : pm.includes('CARD')
          ? 'CARD_SETTLEMENT'
          : 'CASH_RECEIPTS';
    await manager.query(
      `INSERT INTO public.ledger_entries
        (id, library_id, branch_id, journal_id, account_id, direction, amount_minor_units, currency, source_type, source_id, entry_date)
       VALUES
        ($1::uuid, $2::uuid, $8::uuid, $3::uuid, 'STAFF_PAYROLL_EXPENSE', 'DEBIT', $4::bigint, $5, 'STAFF_PAYROLL', $9::uuid, COALESCE($10::date, CURRENT_DATE)),
        ($6::uuid, $2::uuid, $8::uuid, $3::uuid, $7, 'CREDIT', $4::bigint, $5, 'STAFF_PAYROLL', $9::uuid, COALESCE($10::date, CURRENT_DATE))`,
      [randomUUID(), libraryId, journalId, netMinor.toString(), currency || ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY, randomUUID(), creditAccount, meta?.branchId ?? null, meta?.sourceId ?? null, meta?.entryDate ?? null],
    );
    return journalId;
  }

  /** Writes an immutable audit log record inside the caller transaction. */
  async writeAuditLog(manager: EntityManager, entry: PayrollAuditLogEntry): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs (
        id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
        resource_type, resource_id, request_id, reason, old_value, new_value
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS',
        'STAFF_PAYROLL', $6, $7::uuid, $8, $9::jsonb, $10::jsonb
      )`,
      [
        randomUUID(), entry.libraryId, entry.actorId, entry.actorRole, entry.operation,
        entry.resourceId, entry.requestId, entry.reason,
        entry.oldValue ? JSON.stringify(entry.oldValue) : null,
        entry.newValue ? JSON.stringify(entry.newValue) : null,
      ],
    );
  }

  /** Writes a Rule 50 transactional outbox event inside the caller transaction. */
  async writeOutboxEvent(manager: EntityManager, entry: PayrollOutboxEventEntry): Promise<void> {
    const eventId = randomUUID();
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
      [randomUUID(), eventId, entry.eventType, entry.aggregateId, JSON.stringify({ ...entry.payload, eventId }), ADMIN_STAFF_PAYROLL_OUTBOX_SCHEMA_VERSION],
    );
  }
}
