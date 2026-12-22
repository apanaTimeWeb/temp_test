// RESPONSIBILITY: Safe CSV export helpers with formula-injection neutralization and filename sanitization.

import type { ManagerAttendanceAbsenteeReportSampleAbsentee } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';

export function formatAbsenteeLocalIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Escapes CSV fields and neutralizes formula triggers inside quotes. */
export function escapeAbsenteeCsvCell(v: unknown): string {
  const s = String(v ?? '');
  const safe = /^[\u0000-\u0020]*[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function triggerCsvDownload(csvText: string, filename: string): void {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_') || 'absentee_report.csv';
  const content = csvText.startsWith('\uFEFF') ? csvText : `\uFEFF${csvText}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: safeName, hidden: true });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportManagerAbsenteeReportCsv(
  filtered: ManagerAttendanceAbsenteeReportSampleAbsentee[],
  headers?: readonly string[],
): void {
  const headerLabels = headers ?? [
    'Student Name',
    'Smart ID',
    'Shift',
    'Days Absent',
    'Last Seen',
    'Parent Phone',
    'Parent Email',
    'Alert Status',
    'Excused Status',
    'Leave Reason',
  ];

  const headerLine = headerLabels.map(escapeAbsenteeCsvCell).join(',');
  const rows = filtered
    .map((item) =>
      [
        item.name,
        item.smartId,
        item.shift,
        item.daysAbsent,
        item.lastSeen,
        item.parentPhone,
        item.parentEmail,
        item.notified ? 'Notified' : 'Pending Alert',
        item.excused ? 'Excused Leave' : 'Unexcused',
        item.leaveReason ?? '',
      ]
        .map(escapeAbsenteeCsvCell)
        .join(','),
    )
    .join('\r\n');

  triggerCsvDownload(`${headerLine}\r\n${rows}`, `absentee_report_${formatAbsenteeLocalIsoDate(new Date())}.csv`);
}

export function downloadServerAbsenteeReportCsv(csv: string, filename: string): void {
  triggerCsvDownload(csv, filename);
}
