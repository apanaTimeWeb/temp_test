// RESPONSIBILITY: Concern-split parameterized read query for module-owned payroll staff dropdown options.
// FLOW: AdminStaffPayrollService -> admin-staff-payroll-options.repository -> PostgreSQL (TENANT_DB)

import { ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-constants/admin-staff-payroll.constants.js';

import type { EntityManager } from 'typeorm';
import type { AdminStaffPayrollStaffOptionDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';

interface PayrollStaffOptionSqlRow {
  id: string;
  branch_id: string;
  name: string;
  staff_code: string | null;
  role_label: string | null;
  base_salary_minor: string | number | null;
  currency: string | null;
  phone: string | null;
  joining_date?: string | Date | null;
  exit_date?: string | Date | null;
}

/** Lists active staff options (with baseSalaryMinor and phone) scoped to tenant library and optional branch. */
export async function queryPayrollStaffOptions(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<AdminStaffPayrollStaffOptionDomain[]> {
  const rows = (await manager.query(
    `SELECT s.id::text AS id, s.branch_id::text AS branch_id, s.name, s.staff_code,
            s.role_label, s.base_salary_minor::text AS base_salary_minor, s.currency, s.phone,
            (to_jsonb(s)->>'joining_date') AS joining_date,
            (to_jsonb(s)->>'exit_date') AS exit_date
       FROM public.admin_staff s
      WHERE s.library_id = $1::uuid
        AND ($2::uuid IS NULL OR s.branch_id = $2::uuid)
        AND s.status::text = 'ACTIVE'
        AND s.deleted_at IS NULL
      ORDER BY s.name ASC, s.id ASC
      LIMIT 500`,
    [libraryId, branchId ?? null],
  )) as PayrollStaffOptionSqlRow[];
  return rows.map((row) => ({
    id: row.id,
    branchId: row.branch_id,
    name: row.name,
    staffCode: row.staff_code ?? null,
    roleLabel: row.role_label ?? null,
    baseSalaryMinor: String(row.base_salary_minor ?? '0'),
    currency: row.currency?.trim() || ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY,
    phone: row.phone ?? null,
    joiningDate: row.joining_date ? String(row.joining_date).slice(0, 10) : null,
    exitDate: row.exit_date ? String(row.exit_date).slice(0, 10) : null,
  }));
}
