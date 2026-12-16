// RESPONSIBILITY: Pure mapper transforming SQL rows from admin_staff_payrolls into AdminStaffPayrollDomain.
// FLOW: AdminStaffPayrollRepository -> admin-staff-payroll.mapper.ts -> mapped output

import type {
  AdminPayrollDisbursalStatus,
  AdminStaffPayrollDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';

export interface AdminStaffPayrollSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  branch_name?: string | null;
  staff_id: string;
  staff_name?: string | null;
  staff_code?: string | null;
  role_label?: string | null;
  bank_details?: { accountNoMasked?: string; ifsc?: string; bankName?: string } | null;
  payroll_month: string;
  gross_amount_minor: string;
  allowances_minor: string;
  deductions_minor: string;
  advance_salary_deduction_minor: string;
  net_amount_minor: string;
  currency: string;
  status: string;
  payment_method: string | null;
  transaction_ref: string | null;
  attendance_stats: Record<string, number> | null;
  disbursed_at: Date | string | null;
  revision: number;
  created_at: Date | string;
  updated_at: Date | string;
}

export function mapAdminPayrollRowToDomain(row: AdminStaffPayrollSqlRow): AdminStaffPayrollDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    branchName: row.branch_name ?? null,
    staffId: row.staff_id,
    staffName: row.staff_name ?? null,
    staffCode: row.staff_code ?? null,
    roleLabel: row.role_label ?? null,
    bankDetails: row.bank_details ?? null,
    payrollMonth: row.payroll_month,
    grossAmountMinor: String(row.gross_amount_minor ?? '0'),
    allowancesMinor: String(row.allowances_minor ?? '0'),
    deductionsMinor: String(row.deductions_minor ?? '0'),
    advanceSalaryDeductionMinor: String(row.advance_salary_deduction_minor ?? '0'),
    netAmountMinor: String(row.net_amount_minor ?? '0'),
    currency: row.currency ?? 'INR',
    status: row.status as AdminPayrollDisbursalStatus,
    paymentMethod: row.payment_method,
    transactionRef: row.transaction_ref,
    attendanceStats: row.attendance_stats ?? null,
    disbursedAt: row.disbursed_at
      ? row.disbursed_at instanceof Date
        ? row.disbursed_at.toISOString()
        : String(row.disbursed_at)
      : null,
    revision: Number(row.revision ?? 1),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}
