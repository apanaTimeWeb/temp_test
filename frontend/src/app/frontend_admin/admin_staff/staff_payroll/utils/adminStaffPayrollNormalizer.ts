import type { StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import { displayValue } from '@/lib/display_value';

function toInt(val: unknown): number {
  const n = typeof val === 'number' ? val : typeof val === 'string' ? Number(val) : 0;
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

function minorToMajor(val: unknown, currencyCode = 'INR'): number {
  const minor = typeof val === 'number' ? val : typeof val === 'string' ? Number(val) : 0;
  if (!Number.isFinite(minor)) return 0;
  const safeCurrency = /^[A-Z]{3}$/.test(currencyCode.trim().toUpperCase()) ? currencyCode.trim().toUpperCase() : 'INR';
  let fractionDigits = 2;
  try {
    fractionDigits = new Intl.NumberFormat('en-IN', { style: 'currency', currency: safeCurrency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    fractionDigits = 2;
  }
  return minor / (10 ** fractionDigits);
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveDisplayStaffCode(staffCode: unknown, staffId: unknown): string {
  const code = typeof staffCode === 'string' ? staffCode.trim() : '';
  if (code && !UUID_REGEX.test(code)) return code;
  const fallback = typeof staffId === 'string' ? staffId.trim() : '';
  if (fallback && !UUID_REGEX.test(fallback)) return fallback;
  return '—';
}

export function normalizePayrollRecords(rows: Array<Record<string, unknown>>): StaffSalaryRecord[] {
  return rows.map((raw) => {
    const bank = (raw.bankDetails && typeof raw.bankDetails === 'object' ? raw.bankDetails : {}) as Record<string, unknown>;
    const stats = (raw.attendanceStats && typeof raw.attendanceStats === 'object' ? raw.attendanceStats : {}) as Record<string, unknown>;
    const summary = (raw.attendanceSummary && typeof raw.attendanceSummary === 'object' ? raw.attendanceSummary : {}) as Record<string, unknown>;
    const currency = typeof raw.currency === 'string' && raw.currency.trim() ? raw.currency.trim().toUpperCase() : 'INR';
    const rawSuggestedLop = summary.suggestedLopMinor ?? raw.suggestedLopMinor;
    const suggestedLop = rawSuggestedLop !== undefined && rawSuggestedLop !== null ? minorToMajor(rawSuggestedLop, currency) : undefined;
    const rawBase =
      raw.baseSalary !== undefined
        ? toInt(raw.baseSalary)
        : minorToMajor(raw.grossAmountMinor ?? raw.baseSalaryMinor, currency);
    const allowancesVal =
      raw.allowances !== undefined ? toInt(raw.allowances) : minorToMajor(raw.allowancesMinor, currency);
    const deductionsVal =
      raw.deductions !== undefined ? toInt(raw.deductions) : minorToMajor(raw.deductionsMinor, currency);
    const advanceVal =
      raw.advanceSalaryDeduction !== undefined
        ? toInt(raw.advanceSalaryDeduction)
        : minorToMajor(raw.advanceSalaryDeductionMinor ?? raw.advanceDeductionMinor, currency);
    const netVal =
      raw.netPayable !== undefined
        ? toInt(raw.netPayable)
        : minorToMajor(raw.netAmountMinor ?? raw.netPayableMinor, currency);
    // Guard legacy rows where gross_amount_minor already baked in allowances so edit/slip never double-count.
    const baseSalaryVal =
      raw.baseSalary === undefined &&
      allowancesVal > 0 &&
      Math.abs((rawBase - deductionsVal - advanceVal) - netVal) < 0.01 &&
      Math.abs((rawBase + allowancesVal - deductionsVal - advanceVal) - netVal) > 0.01
        ? Math.max(0, rawBase - allowancesVal)
        : rawBase;
    return {
      id: String(raw.id ?? ''),
      staffId: resolveDisplayStaffCode(raw.staffCode, raw.staffId),
      staffName: displayValue(raw.staffName, '—'),
      staffPhone: typeof raw.staffPhone === 'string' && raw.staffPhone.trim() ? raw.staffPhone.trim() : null,
      role: displayValue(raw.role ?? raw.roleLabel, '—'),
      branchId: String(raw.branchId ?? ''),
      branchName: displayValue(raw.branchName ?? raw.branch, '—'),
      month: String(raw.month ?? raw.payrollMonth ?? ''),
      baseSalary: baseSalaryVal,
      allowances: allowancesVal,
      deductions: deductionsVal,
      advanceSalaryDeduction: advanceVal,
      ...(suggestedLop !== undefined ? { suggestedLop } : {}),
      netPayable: netVal,
      currency,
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
        totalWorkingDays: toInt(stats.totalWorkingDays ?? summary.calendarDaysInMonth ?? 0),
        presentDays: toInt(stats.presentDays ?? (toInt(summary.presentDays) + toInt(summary.lateDays))),
        absentDays: toInt(stats.absentDays ?? (toInt(summary.absentDays) + toInt(summary.unpaidLeaveDays))),
        leavesTaken: toInt(stats.leavesTaken ?? (toInt(summary.approvedPaidLeaveDays) + toInt(summary.unpaidLeaveDays))),
      },
    };
  });
}
