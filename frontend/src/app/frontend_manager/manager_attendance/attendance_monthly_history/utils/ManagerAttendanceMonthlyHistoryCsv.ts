// RESPONSIBILITY: Safe CSV formula-injection neutralization, filename sanitization, and client/server CSV download helpers.

import type {
  ManagerAttendanceMonthlyHistoryCsvExport,
  StudentMonthlyAttendanceSummary,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';

export function escapeMonthlyCsvCell(val: unknown): string {
  let str = String(val ?? '');
  if (/^[\u0000-\u0020]*[=+\-@]/.test(str)) str = `'${str}`;
  return `"${str.replace(/"/g, '""')}"`;
}

export function sanitizeCsvFilename(name: string, fallback: string): string {
  const cleaned = name.trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  const safeBase = cleaned.replace(/^\.+/, '') || fallback;
  return safeBase.toLowerCase().endsWith('.csv') ? safeBase : `${safeBase}.csv`;
}

function triggerCsvDownload(csvContent: string, filename: string): void {
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.hidden = true;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadServerMonthlyHistoryCsv(
  payload: ManagerAttendanceMonthlyHistoryCsvExport,
  selectedMonth: string,
): void {
  const fallback = `monthly_attendance_history_${selectedMonth}.csv`;
  const safeName = sanitizeCsvFilename(payload.filename, fallback);
  triggerCsvDownload(payload.csv, safeName);
}

export function exportManagerMonthlyRegisterCsv(
  rows: StudentMonthlyAttendanceSummary[],
  selectedMonth: string,
): void {
  const headers = [
    'Smart ID', 'Student Name', 'Shift', 'Seat', 'Month',
    'Attendance Rate', 'Present Days', 'Absent Days', 'Late Days', 'Total Working Days', 'Total Study Hours',
  ].map(escapeMonthlyCsvCell).join(',');
  const body = rows.map((item) => [
    item.smartId, item.studentName, item.shift, item.seat, item.monthLabel,
    `${item.attendanceRate}%`, item.presentDays, item.absentDays, item.lateDays, item.totalWorkingDays, `${item.totalStudyHours} hrs`,
  ].map(escapeMonthlyCsvCell).join(','));
  const safeName = sanitizeCsvFilename(`monthly_attendance_register_${selectedMonth}.csv`, 'monthly_attendance_register.csv');
  triggerCsvDownload([headers, ...body].join('\r\n'), safeName);
}

export function exportManagerMemberMonthlyHistoryCsv(
  summary: StudentMonthlyAttendanceSummary,
  smartId: string,
  selectedMonth: string,
): void {
  const headers = ['Day', 'Date', 'Day of Week', 'Status', 'In Time', 'Out Time', 'Study Hours', 'Punch Method']
    .map(escapeMonthlyCsvCell)
    .join(',');
  const body = summary.dailyLogs.map((log) => [
    log.dayNumber, log.dateStr, log.dayOfWeek, log.status.toUpperCase(), log.inTime, log.outTime, `${log.studyHours} hrs`, log.verificationMethod,
  ].map(escapeMonthlyCsvCell).join(','));
  const safeName = sanitizeCsvFilename(`monthly_attendance_${smartId}_${selectedMonth}.csv`, 'monthly_attendance_member.csv');
  triggerCsvDownload([headers, ...body].join('\r\n'), safeName);
}
