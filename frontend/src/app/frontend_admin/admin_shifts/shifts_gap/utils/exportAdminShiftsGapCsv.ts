// RESPONSIBILITY: Formula-safe UTF-8 BOM CSV export helper for shift gap audit records.

import type { ShiftGapAuditRecord } from '@/app/frontend_admin/admin_shifts/shifts_gap/types/AdminShiftsGapTypes';
import { toast } from '@/lib/toast';

function formatLocalCsvDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function escapeShiftGapCsvCell(value: unknown): string {
  const s = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const safe = !isFiniteNumber && /^[\u0000-\u0020]*[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export interface ExportShiftGapAuditCsvOptions {
  readonly records: readonly ShiftGapAuditRecord[];
  readonly headers: readonly string[];
  readonly resolveRecommendation: (record: ShiftGapAuditRecord) => string;
  readonly successMessage: string;
}

export function exportShiftGapAuditCsv({
  records,
  headers,
  resolveRecommendation,
  successMessage,
}: ExportShiftGapAuditCsvOptions): void {
  const headerLine = headers.map(escapeShiftGapCsvCell).join(',');
  const bodyLines = records.map((r) =>
    [
      r.branchName,
      r.shiftName,
      r.timings,
      r.totalSeats,
      r.assignedSeats,
      r.gapSeats,
      r.gapPercent,
      r.dailyGapLoss,
      r.monthlyLeakage,
      r.currency ?? 'INR',
      resolveRecommendation(r),
    ]
      .map(escapeShiftGapCsvCell)
      .join(','),
  );
  const csv = `\uFEFF${[headerLine, ...bodyLines].join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), {
    href: url,
    download: `shift_gap_audit_${formatLocalCsvDate()}.csv`,
    hidden: true,
  });
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast.success(successMessage, { id: 'shifts-gap-audit-csv-export' });
}
