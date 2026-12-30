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
import type {
  AdminStaffPayrollAttendanceSummary,
  AdminStaffPayrollDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';

const PAYROLL_SELECT_COLS = `p.id, p.library_id, p.branch_id, p.staff_id, p.payroll_month,
  p.gross_amount_minor, p.allowances_minor, p.deductions_minor, p.advance_salary_deduction_minor,
  p.net_amount_minor, p.currency, p.status::text AS status, p.payment_method, p.transaction_ref,
  p.attendance_stats, p.disbursed_at, p.revision, p.created_at, p.updated_at,
  b.name AS branch_name, s.name AS staff_name, s.staff_code, s.phone AS staff_phone, s.role_label, s.bank_details`;

@Injectable()
export class AdminStaffPayrollReadRepository {
  /** Lists paginated staff payroll entries with deterministic ordering. */
  async listPayrolls(
    manager: EntityManager, libraryId: string, branchId?: string, payrollMonth?: string, status?: string, limit = 25, offset = 0, search?: string,
  ): Promise<{ items: AdminStaffPayrollDomain[]; total: number; activeStaffCount: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE p.library_id = $1::uuid AND p.deleted_at IS NULL`;
    if (branchId) { params.push(branchId); whereSql += ` AND p.branch_id = $${params.length}::uuid`; }
    if (payrollMonth) { params.push(payrollMonth); whereSql += ` AND p.payroll_month = $${params.length}`; }
    if (status) { params.push(status); whereSql += ` AND p.status = $${params.length}::public.admin_staff_payrolls_status_enum`; }
    if (search?.trim()) {
      params.push(`%${search.trim().replace(/[\\%_]/g, '\\$&')}%`);
      const q = `$${params.length}`;
      whereSql += ` AND (COALESCE(s.name, '') ILIKE ${q} ESCAPE '\\' OR COALESCE(s.staff_code, '') ILIKE ${q} ESCAPE '\\' OR COALESCE(s.role_label, '') ILIKE ${q} ESCAPE '\\')`;
    }
    const staffJoin = `LEFT JOIN public.admin_staff s ON s.id = p.staff_id AND s.library_id = p.library_id AND s.deleted_at IS NULL`;
    const countRows = (await manager.query(`SELECT COUNT(*)::int AS total FROM public.admin_staff_payrolls p ${staffJoin}${whereSql}`, params)) as Array<{ total: number }>;
    const headcountRows = (await manager.query(`SELECT COUNT(*)::int AS total FROM public.admin_staff WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND status::text = 'ACTIVE' AND deleted_at IS NULL`, [libraryId, branchId ?? null])) as Array<{ total: number }>;
    const rows = (await manager.query(
      `SELECT ${PAYROLL_SELECT_COLS} FROM public.admin_staff_payrolls p
         LEFT JOIN public.branches b ON b.id = p.branch_id AND b.library_id = p.library_id AND b.deleted_at IS NULL
         ${staffJoin} ${whereSql}
        ORDER BY p.payroll_month DESC, p.created_at DESC, p.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as AdminStaffPayrollSqlRow[];
    return { items: rows.map(mapAdminPayrollRowToDomain), total: Number(countRows[0]?.total ?? 0), activeStaffCount: Number(headcountRows[0]?.total ?? 0) };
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

  /** Verifies that the referenced staff member belongs to the tenant library and branch (allows final payroll for deactivated/inactive/terminated/resigned staff). */
  async staffBelongsToBranch(manager: EntityManager, libraryId: string, branchId: string, staffId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT s.id
         FROM public.admin_staff s
         INNER JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
        WHERE s.id = $1::uuid AND s.library_id = $2::uuid AND s.branch_id = $3::uuid
          AND s.status::text IN ('ACTIVE', 'SUSPENDED', 'DEACTIVATED', 'INACTIVE', 'TERMINATED', 'RESIGNED') AND s.deleted_at IS NULL`,
      [staffId, libraryId, branchId],
    )) as Array<{ id: string }>;
    return rows.length > 0;
  }

  /** Checks for an active (non-soft-deleted) duplicate payroll entry matching partial UQ_adm_stf_pay_staff_mo. */
  async hasDuplicatePayroll(manager: EntityManager, libraryId: string, staffId: string, payrollMonth: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id FROM public.admin_staff_payrolls WHERE library_id = $1::uuid AND staff_id = $2::uuid AND payroll_month = $3 AND deleted_at IS NULL LIMIT 1`,
      [libraryId, staffId, payrollMonth],
    )) as Array<{ id: string }>;
    return rows.length > 0;
  }

  /** Locks a payroll record FOR UPDATE scoped to tenant library and optional branch, returning maker-checker metadata. */
  async findPayrollForUpdate(
    manager: EntityManager,
    libraryId: string,
    payrollId: string,
    branchId?: string,
  ): Promise<{
    id: string; branch_id: string; staff_id?: string; status: string;
    gross_amount_minor?: string; allowances_minor?: string; deductions_minor?: string;
    advance_salary_deduction_minor?: string; net_amount_minor: string; currency: string;
    revision?: number; created_by?: string | null; staff_master_user_id?: string | null;
    staff_bank_details?: { bankName?: string; accountNoMasked?: string; ifsc?: string; upiId?: string } | null;
  } | null> {
    const rows = (await manager.query(
      `SELECT p.id::text AS id, p.branch_id::text AS branch_id, p.staff_id::text AS staff_id, p.status::text AS status,
              p.gross_amount_minor::text AS gross_amount_minor, p.allowances_minor::text AS allowances_minor,
              p.deductions_minor::text AS deductions_minor, p.advance_salary_deduction_minor::text AS advance_salary_deduction_minor,
              p.net_amount_minor::text AS net_amount_minor, p.currency, p.revision,
              p.created_by::text AS created_by, s.master_user_id::text AS staff_master_user_id,
              s.bank_details AS staff_bank_details
         FROM public.admin_staff_payrolls p
         LEFT JOIN public.admin_staff s ON s.id = p.staff_id AND s.library_id = p.library_id
        WHERE p.library_id = $1::uuid AND p.id = $2::uuid AND ($3::uuid IS NULL OR p.branch_id = $3::uuid) AND p.deleted_at IS NULL
        FOR UPDATE OF p`,
      [libraryId, payrollId, branchId ?? null],
    )) as Array<{
      id: string; branch_id: string; staff_id?: string; status: string;
      gross_amount_minor?: string; allowances_minor?: string; deductions_minor?: string;
      advance_salary_deduction_minor?: string; net_amount_minor: string; currency: string;
      revision?: number; created_by?: string | null; staff_master_user_id?: string | null;
      staff_bank_details?: { bankName?: string; accountNoMasked?: string; ifsc?: string; upiId?: string } | null;
    }>;
    return rows[0] ?? null;
  }

  /** Derives read-only attendance & unpaid leave LOP summary across library branches (prevents double-LOP and transfer under-count; FIN-08). */
  async getAttendancePayrollSummary(
    manager: EntityManager,
    libraryId: string,
    _branchId: string,
    staffId: string,
    payrollMonth: string,
    baseGrossMinor: bigint,
  ): Promise<AdminStaffPayrollAttendanceSummary> {
    const [yearStr, monthStr] = payrollMonth.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const calendarDaysInMonth = Number.isInteger(year) && Number.isInteger(month) && month >= 1 && month <= 12
      ? new Date(Date.UTC(year, month, 0)).getUTCDate()
      : 30;
    const monthStart = `${payrollMonth}-01`;
    const monthEnd = `${payrollMonth}-${String(calendarDaysInMonth).padStart(2, '0')}`;
    const [attRows, leaveRows] = await Promise.all([
      manager.query(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'PRESENT' AND (total_hours = 0 OR total_hours >= 4.5))::int AS present_days,
           COUNT(*) FILTER (WHERE status = 'LATE' AND (total_hours = 0 OR total_hours >= 4.5))::int AS late_days,
           COUNT(*) FILTER (WHERE status = 'ABSENT' AND NOT EXISTS (
             SELECT 1 FROM public.admin_staff_leave_requests lr
              WHERE lr.library_id = $1::uuid AND lr.staff_id = $2::uuid
                AND lr.status = 'APPROVED' AND lr.leave_type = 'UNPAID'
                AND lr.deleted_at IS NULL
                AND attendance_date BETWEEN lr.from_date AND lr.to_date
           ))::int AS absent_days,
           COUNT(*) FILTER (WHERE status IN ('PRESENT', 'LATE') AND total_hours > 0 AND total_hours < 4.5)::int AS half_days
         FROM public.admin_staff_attendance
         WHERE library_id = $1::uuid AND staff_id = $2::uuid
           AND attendance_date BETWEEN $3::date AND $4::date AND deleted_at IS NULL`,
        [libraryId, staffId, monthStart, monthEnd],
      ) as Promise<Array<{ present_days?: number; late_days?: number; absent_days?: number; half_days?: number }>>,
      manager.query(
        `SELECT
           COALESCE(SUM(GREATEST(0, (LEAST(to_date, $4::date) - GREATEST(from_date, $3::date)) + 1))
             FILTER (WHERE leave_type = 'UNPAID'), 0)::int AS unpaid_leave_days,
           COALESCE(SUM(GREATEST(0, (LEAST(to_date, $4::date) - GREATEST(from_date, $3::date)) + 1))
             FILTER (WHERE leave_type <> 'UNPAID'), 0)::int AS paid_leave_days
         FROM public.admin_staff_leave_requests
         WHERE library_id = $1::uuid AND staff_id = $2::uuid
           AND status = 'APPROVED' AND from_date <= $4::date AND to_date >= $3::date AND deleted_at IS NULL`,
        [libraryId, staffId, monthStart, monthEnd],
      ) as Promise<Array<{ unpaid_leave_days?: number; paid_leave_days?: number }>>,
    ]);
    const presentDays = Number(attRows[0]?.present_days ?? 0);
    const lateDays = Number(attRows[0]?.late_days ?? 0);
    const absentDays = Number(attRows[0]?.absent_days ?? 0);
    const halfDays = Number(attRows[0]?.half_days ?? 0);
    const unpaidLeaveDays = Number(leaveRows[0]?.unpaid_leave_days ?? 0);
    const approvedPaidLeaveDays = Number(leaveRows[0]?.paid_leave_days ?? 0);
    const maxHalfUnits = BigInt(calendarDaysInMonth) * 2n;
    const rawHalfUnits = BigInt(absentDays) * 2n + BigInt(unpaidLeaveDays) * 2n + BigInt(halfDays);
    const lopHalfUnits = rawHalfUnits > maxHalfUnits ? maxHalfUnits : rawHalfUnits;
    const safeGross = baseGrossMinor > 0n ? baseGrossMinor : 0n;
    const suggestedLopMinor = maxHalfUnits > 0n ? ((safeGross * lopHalfUnits) / maxHalfUnits).toString() : '0';
    return { absentDays, halfDays, unpaidLeaveDays, presentDays, lateDays, approvedPaidLeaveDays, calendarDaysInMonth, suggestedLopMinor };
  }
}
