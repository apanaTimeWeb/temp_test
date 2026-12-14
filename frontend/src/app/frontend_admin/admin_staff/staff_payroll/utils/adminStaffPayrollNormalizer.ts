import type { StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';

function toInt(val: unknown): number {
  const n = typeof val === 'number' ? val : typeof val === 'string' ? Number(val) : 0;
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

export function normalizePayrollRecords(rows: Array<Record<string, unknown>>): StaffSalaryRecord[] {
  return rows.map((raw) => {
    const bank = (raw.bankDetails && typeof raw.bankDetails === 'object' ? raw.bankDetails : {}) as Record<string, unknown>;
    const stats = (raw.attendanceStats && typeof raw.attendanceStats === 'object' ? raw.attendanceStats : {}) as Record<string, unknown>;
    return {
      id: String(raw.id ?? ''),
      staffId: String(raw.staffId ?? ''),
      staffName: String(raw.staffName ?? 'Staff Member'),
      role: String(raw.role ?? 'STAFF'),
      branchId: String(raw.branchId ?? ''),
      branchName: String(raw.branchName ?? 'Main Branch'),
      month: String(raw.month ?? raw.payrollMonth ?? ''),
      baseSalary: raw.baseSalary !== undefined ? toInt(raw.baseSalary) : toInt(raw.baseSalaryMinor),
      allowances: raw.allowances !== undefined ? toInt(raw.allowances) : toInt(raw.allowancesMinor),
      deductions: raw.deductions !== undefined ? toInt(raw.deductions) : toInt(raw.deductionsMinor),
      advanceSalaryDeduction:
        raw.advanceSalaryDeduction !== undefined ? toInt(raw.advanceSalaryDeduction) : toInt(raw.advanceDeductionMinor),
      netPayable: raw.netPayable !== undefined ? toInt(raw.netPayable) : toInt(raw.netPayableMinor),
      status: (raw.status as StaffSalaryRecord['status']) ?? 'PENDING',
      disbursedAt: (raw.disbursedAt ?? null) as string | null,
      paymentMethod: (raw.paymentMethod ?? null) as StaffSalaryRecord['paymentMethod'],
      transactionRef: (raw.transactionRef ?? null) as string | null,
      bankDetails: {
        accountNoMasked: String(bank.accountNoMasked ?? 'XXXX'),
        ifsc: String(bank.ifsc ?? ''),
        bankName: String(bank.bankName ?? ''),
      },
      attendanceStats: {
        totalWorkingDays: toInt(stats.totalWorkingDays ?? 30),
        presentDays: toInt(stats.presentDays ?? 0),
        absentDays: toInt(stats.absentDays ?? 0),
        leavesTaken: toInt(stats.leavesTaken ?? 0),
      },
    };
  });
}
