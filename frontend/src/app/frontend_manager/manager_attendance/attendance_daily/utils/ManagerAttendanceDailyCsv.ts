// RESPONSIBILITY: Safe CSV export helpers with formula-injection neutralization and filename sanitization.

import type { Student } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';

export function escapeDailyAttendanceCsvCell(val: unknown): string {
  let str = String(val ?? '');
  if (/^[\u0000-\u0020]*[=+\-@\t\r]/.test(str)) str = `'${str}`;
  return `"${str.replace(/"/g, '""')}"`;
}

function triggerCsvDownload(csvContent: string, filename: string): void {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_') || 'attendance_daily.csv';
  const content = csvContent.startsWith('\uFEFF') ? csvContent : `\uFEFF${csvContent}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), { href: url, download: safeName, hidden: true });
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportManagerAttendanceDailyCsv(
  students: Student[],
  dateLabel: string,
  headers?: readonly string[],
): void {
  const headerLabels = headers ?? ['Smart ID', 'Name', 'Shift', 'Status', 'In Time', 'Out Time'];
  const headerLine = headerLabels.map(escapeDailyAttendanceCsvCell).join(',');
  const rows = students
    .map((s) =>
      [s.smartId, s.name, s.shift, s.status ?? 'unmarked', s.inTime || '', s.outTime || '']
        .map(escapeDailyAttendanceCsvCell)
        .join(','),
    )
    .join('\r\n');
  const slug = dateLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  triggerCsvDownload(`${headerLine}\r\n${rows}`, `attendance_register_${slug}_${new Date().toISOString().slice(0, 10)}.csv`);
}

export function downloadServerDailyAttendanceCsv(csv: string, filename: string): void {
  triggerCsvDownload(csv, filename);
}
