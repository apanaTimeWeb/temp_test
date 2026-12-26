import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import { formatDate, resolveRefundMajorAmount } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/AdminFinanceRefundsFormat';
import { escapeRefundHtml } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsScope';
import { toast } from '@/lib/toast';

function formatLocalRefundsExportDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const EXPORT_HEADERS = [
  'Ref ID', 'Student Name', 'Smart ID', 'Branch', 'Exit Date',
  'Currency', 'Deposit Held', 'Deductions', 'Net Refund',
  'Status', 'Payment Method', 'Processed Date', 'Rejection Reason',
];

function triggerRefundDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeRefundCsvCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const safeText = !isFiniteNumber && /^[\u0000-\u0020]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function escapeRefundExcelCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const safeText = !isFiniteNumber && /^[\u0000-\u0020]*[=+\-@]/.test(text) ? `'${text}` : text;
  return escapeRefundHtml(safeText);
}

export function exportAdminFinanceRefundsCsv(refunds: AdminFinanceRefund[], fallbackBranchName?: string): void {
  const rows = refunds.map((r) => {
    const currencyCode = r.currencyCode ?? 'INR';
    const unit = r.amountUnit ?? 'major';
    return [
      r.id,
      r.studentName,
      r.smartId,
      r.branchName ?? fallbackBranchName ?? '—',
      r.exitDate ? formatDate(r.exitDate) : '—',
      currencyCode,
      resolveRefundMajorAmount(r.depositHeld, currencyCode, unit),
      resolveRefundMajorAmount(r.deductionAmount, currencyCode, unit),
      resolveRefundMajorAmount(r.netRefund, currencyCode, unit),
      r.status.toUpperCase(),
      r.paymentMethod ?? '—',
      r.processedDate ? formatDate(r.processedDate) : '—',
      r.rejectionReason ?? '—',
    ].map(escapeRefundCsvCell);
  });
  const csv = `\uFEFF${[EXPORT_HEADERS.map(escapeRefundCsvCell).join(','), ...rows.map((row) => row.join(','))].join('\r\n')}`;
  triggerRefundDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    `admin-finance-refunds-${formatLocalRefundsExportDate()}.csv`,
  );
  toast.success(`Exported ${refunds.length} refund records to CSV`, { id: 'refunds-csv-export' });
}

export function exportAdminFinanceRefundsExcel(refunds: AdminFinanceRefund[], fallbackBranchName?: string): void {
  const rows = refunds.map((r) => {
    const currencyCode = r.currencyCode ?? 'INR';
    const unit = r.amountUnit ?? 'major';
    return [
      r.id,
      r.studentName,
      r.smartId,
      r.branchName ?? fallbackBranchName ?? '—',
      r.exitDate ? formatDate(r.exitDate) : '—',
      currencyCode,
      resolveRefundMajorAmount(r.depositHeld, currencyCode, unit),
      resolveRefundMajorAmount(r.deductionAmount, currencyCode, unit),
      resolveRefundMajorAmount(r.netRefund, currencyCode, unit),
      r.status.toUpperCase(),
      r.paymentMethod ?? '—',
      r.processedDate ? formatDate(r.processedDate) : '—',
      r.rejectionReason ?? '—',
    ];
  });
  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
      <style>
        table { border-collapse: collapse; width: 100%; font-family: sans-serif; font-size: 12px; }
        th { background-color: #047857; color: #ffffff; font-weight: bold; padding: 10px; border: 1px solid #065f46; text-align: left; }
        td { padding: 8px; border: 1px solid #cbd5e1; } tr:nth-child(even) { background-color: #ecfdf5; }
      </style>
    </head>
    <body><table>
      <thead><tr>${EXPORT_HEADERS.map((h) => `<th>${escapeRefundExcelCell(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeRefundExcelCell(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></body></html>
  `.trim();
  triggerRefundDownload(
    new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' }),
    `admin-finance-refunds-${formatLocalRefundsExportDate()}.xls`,
  );
  toast.success(`Exported ${refunds.length} refunds to Excel (.xls) for CA/Accounts`, { id: 'refunds-excel-export' });
}
