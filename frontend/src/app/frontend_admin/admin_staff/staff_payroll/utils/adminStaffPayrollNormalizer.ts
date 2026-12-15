import type { StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import { displayValue } from '@/lib/display_value';

function toInt(val: unknown): number {
  const n = typeof val === 'number' ? val : typeof val === 'string' ? Number(val) : 0;
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

function minorToRupees(val: unknown): number {
  const minor = typeof val === 'number' ? val : typeof val === 'string' ? Number(val) : 0;
  return Number.isFinite(minor) ? Math.round(minor / 100) : 0;
}

export function normalizePayrollRecords(rows: Array<Record<string, unknown>>): StaffSalaryRecord[] {
  return rows.map((raw) => {
    const bank = (raw.bankDetails && typeof raw.bankDetails === 'object' ? raw.bankDetails : {}) as Record<string, unknown>;
    const stats = (raw.attendanceStats && typeof raw.attendanceStats === 'object' ? raw.attendanceStats : {}) as Record<string, unknown>;
    return {
      id: String(raw.id ?? ''),
      staffId: String(raw.staffCode ?? raw.staffId ?? ''),
      staffName: displayValue(raw.staffName, '—'),
      role: displayValue(raw.role ?? raw.roleLabel, '—'),
      branchId: String(raw.branchId ?? ''),
      branchName: displayValue(raw.branchName ?? raw.branch, '—'),
      month: String(raw.month ?? raw.payrollMonth ?? ''),
      baseSalary:
        raw.baseSalary !== undefined
          ? toInt(raw.baseSalary)
          : minorToRupees(raw.grossAmountMinor ?? raw.baseSalaryMinor),
      allowances:
        raw.allowances !== undefined ? toInt(raw.allowances) : minorToRupees(raw.allowancesMinor),
      deductions:
        raw.deductions !== undefined ? toInt(raw.deductions) : minorToRupees(raw.deductionsMinor),
      advanceSalaryDeduction:
        raw.advanceSalaryDeduction !== undefined
          ? toInt(raw.advanceSalaryDeduction)
          : minorToRupees(raw.advanceSalaryDeductionMinor ?? raw.advanceDeductionMinor),
      netPayable:
        raw.netPayable !== undefined
          ? toInt(raw.netPayable)
          : minorToRupees(raw.netAmountMinor ?? raw.netPayableMinor),
      status: (raw.status as StaffSalaryRecord['status']) ?? 'PENDING',
      disbursedAt: (raw.disbursedAt ?? null) as string | null,
      paymentMethod: (raw.paymentMethod ?? null) as StaffSalaryRecord['paymentMethod'],
      transactionRef: (raw.transactionRef ?? null) as string | null,
      bankDetails: {
        accountNoMasked: displayValue(bank.accountNoMasked, '—'),
        ifsc: displayValue(bank.ifsc, '—'),
        bankName: displayValue(bank.bankName, '—'),
      },
      attendanceStats: {
        totalWorkingDays: toInt(stats.totalWorkingDays ?? 0),
        presentDays: toInt(stats.presentDays ?? 0),
        absentDays: toInt(stats.absentDays ?? 0),
        leavesTaken: toInt(stats.leavesTaken ?? 0),
      },
    };
  });
}
