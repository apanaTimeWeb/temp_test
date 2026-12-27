import type { StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import { toast } from '@/lib/toast';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';

export function escapePayrollCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const isNum = typeof value === 'number' && Number.isFinite(value);
  const safe = !isNum && /^[\u0000-\u0020]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function escapePayrollHtml(value: unknown): string {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function escapePayrollExcelCell(value: unknown): string {
  const raw = String(value ?? '');
  const isNum = typeof value === 'number' && Number.isFinite(value);
  const safe = !isNum && /^[\u0000-\u0020]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return escapePayrollHtml(safe);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportStaffPayrollCsv(records: readonly StaffSalaryRecord[], selectedMonth: string): void {
  if (records.length === 0) {
    toast.info('No payroll records to export', { id: 'admin-staff-payroll-empty-csv' });
    return;
  }
  const headers = [
    'Staff ID', 'Staff Name', 'Role', 'Branch', 'Month',
    'Base Salary (₹)', 'Allowances (₹)', 'Deductions (₹)', 'Advance Settled (₹)', 'Net Payable (₹)',
    'Status', 'Bank Name', 'Account Number', 'IFSC Code', 'Payment Method', 'Transaction Ref / UTR', 'Disbursed At',
  ];
  const rows = records.map((r) => [
    escapePayrollCsvCell(r.staffId), escapePayrollCsvCell(r.staffName), escapePayrollCsvCell(r.role), escapePayrollCsvCell(r.branchName), escapePayrollCsvCell(r.month),
    r.baseSalary, r.allowances, r.deductions, r.advanceSalaryDeduction || 0, r.netPayable,
    escapePayrollCsvCell(r.status), escapePayrollCsvCell(r.bankDetails.bankName), escapePayrollCsvCell(r.bankDetails.accountNoMasked), escapePayrollCsvCell(r.bankDetails.ifsc),
    escapePayrollCsvCell(r.paymentMethod || '—'), escapePayrollCsvCell(r.transactionRef || '—'), escapePayrollCsvCell(r.disbursedAt || '—'),
  ]);
  const blob = new Blob(['\uFEFF' + [headers.map(escapePayrollCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, `admin-staff-payroll-register-${selectedMonth || 'all'}.csv`);
  toast.success(`Exported ${records.length} payroll records to CSV`, { id: 'admin-staff-payroll-csv' });
}

function resolvePayrollLocale(locale?: string): string {
  if (locale === 'hi') return 'hi-IN';
  if (locale === 'en') return 'en-IN';
  if (locale) return locale;
  return typeof document !== 'undefined' && document.documentElement.lang === 'hi' ? 'hi-IN' : 'en-IN';
}

export function exportStaffPayrollExcel(records: readonly StaffSalaryRecord[], selectedMonth: string, locale?: string): void {
  if (records.length === 0) {
    toast.info('No payroll records to export', { id: 'admin-staff-payroll-empty-excel' });
    return;
  }
  const intlLocale = resolvePayrollLocale(locale);
  const generatedAt = new Date().toLocaleString(intlLocale);
  const headers = [
    'Staff ID', 'Name', 'Role', 'Branch', 'Month',
    'Base Salary (INR)', 'Allowances (INR)', 'Deductions (INR)', 'Advance Settled (INR)', 'Net Payable (INR)',
    'Status', 'Bank Name', 'Account No', 'IFSC', 'Payment Method', 'UTR / Ref', 'Disbursed At',
  ];
  const rows = records.map((r) => [
    escapePayrollCsvCell(r.staffId), escapePayrollCsvCell(r.staffName), escapePayrollCsvCell(r.role), escapePayrollCsvCell(r.branchName), escapePayrollCsvCell(r.month),
    r.baseSalary, r.allowances, r.deductions, r.advanceSalaryDeduction || 0, r.netPayable,
    escapePayrollCsvCell(r.status), escapePayrollCsvCell(r.bankDetails.bankName), escapePayrollCsvCell(r.bankDetails.accountNoMasked), escapePayrollCsvCell(r.bankDetails.ifsc),
    escapePayrollCsvCell(r.paymentMethod || '—'), escapePayrollCsvCell(r.transactionRef || '—'),
    escapePayrollCsvCell(r.disbursedAt && !Number.isNaN(Date.parse(r.disbursedAt)) ? new Date(r.disbursedAt).toLocaleString(intlLocale) : '—'),
  ]);
  const lines = [
    escapePayrollCsvCell('Staff Payroll Register'),
    `${escapePayrollCsvCell('Disbursement Period')},${escapePayrollCsvCell(selectedMonth || 'ALL')},${escapePayrollCsvCell('Generated')},${escapePayrollCsvCell(generatedAt)}`,
    '',
    headers.map(escapePayrollCsvCell).join(','),
    ...rows.map((r) => r.join(',')),
  ];
  // Genuine UTF-8 BOM CSV avoids Excel fake-HTML-.xls format/security warnings without unapproved packages.
  triggerDownload(new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' }), `admin-staff-payroll-register-${selectedMonth || 'all'}-excel.csv`);
  toast.success(`Exported ${records.length} payroll records as Excel-compatible CSV`, { id: 'admin-staff-payroll-excel' });
}

export function sharePayrollSlipWhatsApp(record: StaffSalaryRecord, phone?: string): void {
  const digits = (phone ?? '').replace(/\D/g, '');
  const phonePath = digits.length >= 7 ? (digits.length === 10 ? `91${digits}` : digits) : '';
  const slipText = `*Monthly Salary Slip*\n` +
    `Employee: ${record.staffName} (${record.staffId})\n` +
    `Designation: ${record.role}\nBranch: ${record.branchName}\nMonth: ${record.month}\n---------------------------\n` +
    `• Basic Salary: ₹${record.baseSalary.toLocaleString('en-IN')}\n` +
    `• Allowances / Bonus: +₹${record.allowances.toLocaleString('en-IN')}\n` +
    `• Deductions: -₹${record.deductions.toLocaleString('en-IN')}\n` +
    (record.advanceSalaryDeduction > 0 ? `• Advance Settled: -₹${record.advanceSalaryDeduction.toLocaleString('en-IN')}\n` : '') +
    `---------------------------\n*Net Take-Home: ₹${record.netPayable.toLocaleString('en-IN')}*\n` +
    `Status: ${record.status}\n` +
    `For bank transfer & UTR details, please check your salary slip in the portal.\n` +
    `---------------------------\nOfficial system generated salary slip.`;
  if (typeof window !== 'undefined') {
    const popup = window.open(`https://wa.me/${phonePath}?text=${encodeURIComponent(slipText)}`, '_blank', 'noopener,noreferrer');
    if (!popup) {
      toast.error('Popup was blocked by the browser. Please allow popups to open WhatsApp.', { id: 'admin-staff-payroll-wa-blocked' });
      return;
    }
    popup.opener = null;
    if (phonePath) {
      recordAdminManualWhatsappDispatch({
        recipientPhone: phonePath,
        messageContent: slipText,
        messageType: 'salary_slip',
        branchId: record.branchId,
      });
    }
  }
}
