// RESPONSIBILITY: Pure domain models for staff payroll and salary slip.
// FLOW: AdminStaffPayrollCommandController | AdminStaffPayrollQueryController | AdminStaffPayrollRepository | AdminStaffPayrollService | +1 more -> admin-staff-payroll.domain.ts

export type AdminPayrollDisbursalStatus = 'PENDING' | 'DISBURSED' | 'ON_HOLD';

export interface AdminStaffPayrollAttendanceSummary {
  readonly absentDays: number;
  readonly halfDays: number;
  readonly unpaidLeaveDays: number;
  readonly presentDays: number;
  readonly lateDays: number;
  readonly approvedPaidLeaveDays: number;
  readonly calendarDaysInMonth: number;
  readonly suggestedLopMinor: string;
}

export interface AdminStaffPayrollDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly staffId: string;
  readonly staffName: string | null;
  readonly staffCode: string | null;
  readonly staffPhone?: string | null;
  readonly roleLabel: string | null;
  readonly bankDetails: { readonly accountNoMasked?: string; readonly ifsc?: string; readonly bankName?: string } | null;
  readonly payrollMonth: string;
  readonly grossAmountMinor: string;
  readonly allowancesMinor: string;
  readonly deductionsMinor: string;
  readonly advanceSalaryDeductionMinor: string;
  readonly netAmountMinor: string;
  readonly currency: string;
  readonly status: AdminPayrollDisbursalStatus;
  readonly paymentMethod: string | null;
  readonly transactionRef: string | null;
  readonly attendanceStats: Record<string, number> | null;
  readonly attendanceSummary?: AdminStaffPayrollAttendanceSummary | null;
  readonly disbursedAt: string | null;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AdminStaffPayrollStaffOptionDomain {
  readonly id: string;
  readonly branchId: string;
  readonly name: string;
  readonly staffCode: string | null;
  readonly roleLabel: string | null;
  readonly baseSalaryMinor: string;
  readonly currency: string;
  readonly phone: string | null;
  readonly joiningDate?: string | null;
  readonly exitDate?: string | null;
}
