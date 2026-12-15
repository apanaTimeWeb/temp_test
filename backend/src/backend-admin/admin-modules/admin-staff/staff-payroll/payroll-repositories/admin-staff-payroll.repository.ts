// RESPONSIBILITY: Parameterized SQL repository for monthly staff payroll generation, slips & disbursal.
// FLOW: AdminStaffPayrollService -> AdminStaffPayrollRepository -> PostgreSQL (admin_staff_payrolls, branches, admin_staff, ledger_entries)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminStaffPayrollConflictException,
  AdminStaffPayrollNotFoundException,
  AdminStaffPayrollValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-exceptions/admin-staff-payroll.exceptions.js';
import { type AdminStaffPayrollSqlRow, mapAdminPayrollRowToDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-mappers/admin-staff-payroll.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminStaffPayrollDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';

/**
 * [Scope: TENANT_DB] admin-staff-payroll.repository implementation.
 */
@Injectable()
export class AdminStaffPayrollRepository {
  async listPayrolls(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    payrollMonth?: string,
    status?: string,
    limit = 25,
    offset = 0,
  ): Promise<{ items: AdminStaffPayrollDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE p.library_id = $1::uuid AND p.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND p.branch_id = $${params.length}::uuid`;
    }
    if (payrollMonth) {
      params.push(payrollMonth);
      whereSql += ` AND p.payroll_month = $${params.length}`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND p.status = $${params.length}`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_staff_payrolls p${whereSql}`,
      params,
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;
    const rows = (await manager.query(
      `SELECT p.*,
              b.name AS branch_name,
              s.name AS staff_name,
              s.staff_code,
              s.role_label,
              s.bank_details
         FROM public.admin_staff_payrolls p
         LEFT JOIN public.branches b ON b.id = p.branch_id AND b.library_id = p.library_id AND b.deleted_at IS NULL
         LEFT JOIN public.admin_staff s ON s.id = p.staff_id AND s.library_id = p.library_id AND s.deleted_at IS NULL
        ${whereSql}
        ORDER BY p.payroll_month DESC, p.created_at DESC
        LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...params, limit, offset],
    )) as AdminStaffPayrollSqlRow[];
    return { items: rows.map(mapAdminPayrollRowToDomain), total };
  }

  /**
   * @description Executes getSlipById operation.
   * @returns Promise resolving to the operation result.
   */
  async getSlipById(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<AdminStaffPayrollDomain> {
    const rows = (await manager.query(
      `SELECT p.*,
              b.name AS branch_name,
              s.name AS staff_name,
              s.staff_code,
              s.role_label,
              s.bank_details
         FROM public.admin_staff_payrolls p
         LEFT JOIN public.branches b ON b.id = p.branch_id AND b.library_id = p.library_id AND b.deleted_at IS NULL
         LEFT JOIN public.admin_staff s ON s.id = p.staff_id AND s.library_id = p.library_id AND s.deleted_at IS NULL
        WHERE p.library_id = $1::uuid AND p.id = $2::uuid AND ($3::uuid IS NULL OR p.branch_id = $3::uuid) AND p.deleted_at IS NULL`,
      [libraryId, id, branchId ?? null],
    )) as AdminStaffPayrollSqlRow[];
    if (rows.length === 0) throw new AdminStaffPayrollNotFoundException();
    return mapAdminPayrollRowToDomain(rows[0]!);
  }

  async createPayroll(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      staffId: string;
      payrollMonth: string;
      grossAmountMinor: string;
      allowancesMinor: string;
      deductionsMinor: string;
      advanceSalaryDeductionMinor: string;
      netAmountMinor: string;
      currency: string;
      attendanceStats: Record<string, number> | null;
    },
  ): Promise<AdminStaffPayrollDomain> {
    const staffCheck = (await manager.query(
      `SELECT id FROM public.admin_staff WHERE id = $1::uuid AND library_id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
      [input.staffId, input.libraryId, input.branchId],
    )) as Array<{ id: string }>;
    if (staffCheck.length === 0) {
      throw new AdminStaffPayrollValidationException('Referenced staffId does not belong to branchId/libraryId');
    }

    const dup = (await manager.query(
      `SELECT id FROM public.admin_staff_payrolls WHERE library_id = $1::uuid AND staff_id = $2::uuid AND payroll_month = $3 AND deleted_at IS NULL`,
      [input.libraryId, input.staffId, input.payrollMonth],
    )) as Array<{ id: string }>;
    if (dup.length > 0) {
      throw new AdminStaffPayrollConflictException('Payroll already exists for this staff member and month');
    }

    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_staff_payrolls (
        library_id, branch_id, staff_id, payroll_month,
        gross_amount_minor, allowances_minor, deductions_minor, advance_salary_deduction_minor, net_amount_minor,
        currency, status, attendance_stats
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4,
        $5::bigint, $6::bigint, $7::bigint, $8::bigint, $9::bigint,
        $10, 'PENDING', $11::jsonb
      ) RETURNING *`,
      [
        input.libraryId,
        input.branchId,
        input.staffId,
        input.payrollMonth,
        input.grossAmountMinor,
        input.allowancesMinor,
        input.deductionsMinor,
        input.advanceSalaryDeductionMinor,
        input.netAmountMinor,
        input.currency,
        input.attendanceStats ? JSON.stringify(input.attendanceStats) : null,
      ],
    )) as AdminStaffPayrollSqlRow[];
    return mapAdminPayrollRowToDomain(rows[0]!);
  }

  async disbursePayroll(
    manager: EntityManager,
    libraryId: string,
    payrollId: string,
    paymentMethod: string,
    transactionRef: string | null,
    branchId?: string,
  ): Promise<AdminStaffPayrollDomain> {
    const existing = extractReturningRows(await manager.query(
      `SELECT status, net_amount_minor::text AS net_amount_minor, currency
       FROM public.admin_staff_payrolls
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
       FOR UPDATE`,
      [libraryId, payrollId, branchId ?? null],
    )) as Array<{ status: string; net_amount_minor: string; currency: string }>;
    if (existing.length === 0) throw new AdminStaffPayrollNotFoundException();
    if (existing[0]!.status !== 'PENDING') {
      throw new AdminStaffPayrollConflictException(`Payroll status is ${existing[0]!.status} and cannot be disbursed`);
    }

    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_staff_payrolls
          SET status = 'DISBURSED',
              payment_method = $3,
              transaction_ref = $4,
              disbursed_at = NOW(),
              updated_at = NOW(),
              revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($5::uuid IS NULL OR branch_id = $5::uuid) AND status = 'PENDING' AND deleted_at IS NULL
        RETURNING *`,
      [libraryId, payrollId, paymentMethod, transactionRef, branchId ?? null],
    )) as AdminStaffPayrollSqlRow[];
    if (rows.length === 0) throw new AdminStaffPayrollConflictException('Payroll has already been disbursed');

    const netMinor = BigInt(existing[0]!.net_amount_minor ?? '0');
    if (netMinor > 0n) {
      const journalId = randomUUID();
      await manager.query(
        `INSERT INTO public.ledger_entries
          (id, library_id, journal_id, account_id, direction, amount_minor_units, currency)
         VALUES
          ($1::uuid, $2::uuid, $3::uuid, 'STAFF_PAYROLL_EXPENSE', 'DEBIT', $4::bigint, $5),
          ($6::uuid, $2::uuid, $3::uuid, 'CASH_RECEIPTS', 'CREDIT', $4::bigint, $5)`,
        [randomUUID(), libraryId, journalId, netMinor.toString(), existing[0]!.currency || 'INR', randomUUID()],
      );
    }
    return mapAdminPayrollRowToDomain(rows[0]!);
  }

  async insertAuditLog(
    manager: EntityManager,
    entry: {
      libraryId: string;
      actorId?: string | null;
      operation: string;
      resourceType: string;
      resourceId: string;
      reason: string;
    },
  ): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, actor_id, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, library_id)
       VALUES ($1::uuid, $2::uuid, $3, NOW(), 'SUCCESS', $4, $5, $6::uuid, $7, $8::uuid)`,
      [
        randomUUID(),
        entry.actorId ?? null,
        entry.operation,
        entry.resourceType,
        entry.resourceId,
        randomUUID(),
        entry.reason,
        entry.libraryId,
      ],
    );
  }
}
