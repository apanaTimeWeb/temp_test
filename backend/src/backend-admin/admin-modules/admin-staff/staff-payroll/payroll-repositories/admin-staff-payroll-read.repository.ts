// RESPONSIBILITY: Concern-split read repository for monthly staff payroll listings, slips, ownership checks, and row locking.
// FLOW: AdminStaffPayrollService -> AdminStaffPayrollReadRepository -> PostgreSQL (TENANT_DB)

import { Injectable } from '@nestjs/common';

import {
  AdminStaffPayrollNotFoundException,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-exceptions/admin-staff-payroll.exceptions.js';
import {
  type AdminStaffPayrollSqlRow,
  mapAdminPayrollRowToDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-mappers/admin-staff-payroll.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminStaffPayrollDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';

const PAYROLL_SELECT_COLS = `p.id, p.library_id, p.branch_id, p.staff_id, p.payroll_month,
  p.gross_amount_minor, p.allowances_minor, p.deductions_minor, p.advance_salary_deduction_minor,
  p.net_amount_minor, p.currency, p.status::text AS status, p.payment_method, p.transaction_ref,
  p.attendance_stats, p.disbursed_at, p.revision, p.created_at, p.updated_at,
  b.name AS branch_name, s.name AS staff_name, s.staff_code, s.role_label, s.bank_details`;

@Injectable()
export class AdminStaffPayrollReadRepository {
  /** Lists paginated staff payroll entries with deterministic ordering. */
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
      whereSql += ` AND p.status = $${params.length}::public.admin_staff_payrolls_status_enum`;
    }
    const countRows = (await manager.query(`SELECT COUNT(*)::int AS total FROM public.admin_staff_payrolls p${whereSql}`, params)) as Array<{ total: number }>;
    const rows = (await manager.query(
      `SELECT ${PAYROLL_SELECT_COLS}
         FROM public.admin_staff_payrolls p
         LEFT JOIN public.branches b ON b.id = p.branch_id AND b.library_id = p.library_id AND b.deleted_at IS NULL
         LEFT JOIN public.admin_staff s ON s.id = p.staff_id AND s.library_id = p.library_id AND s.deleted_at IS NULL
        ${whereSql}
        ORDER BY p.payroll_month DESC, p.created_at DESC, p.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as AdminStaffPayrollSqlRow[];
    return { items: rows.map(mapAdminPayrollRowToDomain), total: Number(countRows[0]?.total ?? 0) };
  }

  /** Fetches a single salary slip scoped to tenant library and optional branch. */
  async getSlipById(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<AdminStaffPayrollDomain> {
    const rows = (await manager.query(
      `SELECT ${PAYROLL_SELECT_COLS}
         FROM public.admin_staff_payrolls p
         LEFT JOIN public.branches b ON b.id = p.branch_id AND b.library_id = p.library_id AND b.deleted_at IS NULL
         LEFT JOIN public.admin_staff s ON s.id = p.staff_id AND s.library_id = p.library_id AND s.deleted_at IS NULL
        WHERE p.library_id = $1::uuid AND p.id = $2::uuid AND ($3::uuid IS NULL OR p.branch_id = $3::uuid) AND p.deleted_at IS NULL`,
      [libraryId, id, branchId ?? null],
    )) as AdminStaffPayrollSqlRow[];
    if (rows.length === 0) throw new AdminStaffPayrollNotFoundException();
    return mapAdminPayrollRowToDomain(rows[0]!);
  }

  /** Verifies that the referenced staff member belongs to the tenant library and branch. */
  async staffBelongsToBranch(manager: EntityManager, libraryId: string, branchId: string, staffId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id FROM public.admin_staff WHERE id = $1::uuid AND library_id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
      [staffId, libraryId, branchId],
    )) as Array<{ id: string }>;
    return rows.length > 0;
  }

  /** Checks for duplicate payroll entry (including soft-deleted rows for non-partial UQ_adm_stf_pay_staff_mo). */
  async hasDuplicatePayroll(manager: EntityManager, libraryId: string, staffId: string, payrollMonth: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id FROM public.admin_staff_payrolls WHERE library_id = $1::uuid AND staff_id = $2::uuid AND payroll_month = $3 LIMIT 1`,
      [libraryId, staffId, payrollMonth],
    )) as Array<{ id: string }>;
    return rows.length > 0;
  }

  /** Locks a payroll record FOR UPDATE scoped to tenant library and optional branch. */
  async findPayrollForUpdate(
    manager: EntityManager,
    libraryId: string,
    payrollId: string,
    branchId?: string,
  ): Promise<{ id: string; branch_id: string; status: string; net_amount_minor: string; currency: string } | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id, status::text AS status,
              net_amount_minor::text AS net_amount_minor, currency
         FROM public.admin_staff_payrolls
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, payrollId, branchId ?? null],
    )) as Array<{ id: string; branch_id: string; status: string; net_amount_minor: string; currency: string }>;
    return rows[0] ?? null;
  }
}
