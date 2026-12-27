import type { StaffAttendanceRecord } from '@/app/frontend_admin/admin_staff/staff_attendance/schemas/AdminStaffAttendanceSchema';
import { displayValue } from '@/lib/display_value';
import { toast } from '@/lib/toast';

export function escapeAttendanceCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const isNum = typeof value === 'number' && Number.isFinite(value);
  const safe = !isNum && /^[\u0000-\u0020]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function escapeAttendanceHtml(value: unknown): string {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function escapeAttendanceExcelCell(value: unknown): string {
  const raw = String(value ?? '');
  const isNum = typeof value === 'number' && Number.isFinite(value);
  const safe = !isNum && /^[\u0000-\u0020]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return escapeAttendanceHtml(safe);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const safeStaffRef = (id: string) => (!id || UUID_RE.test(id) ? '—' : id);

export interface AttendanceExportLabels {
  csvSuccess?: (count: number) => string;
  excelSuccess?: (count: number) => string;
  monthlyCsvSuccess?: (count: number, month: string) => string;
  monthlyExcelSuccess?: (count: number, month: string) => string;
}

export function downloadStaffAttendanceCsv(records: readonly StaffAttendanceRecord[], selectedDate: string, labels?: AttendanceExportLabels): void {
  const headers = ['Staff Name', 'Role', 'Branch', 'Shift', 'Clock In', 'Clock Out', 'Total Hours', 'Status'];
  const rows = records.map((r) => [
    escapeAttendanceCsvCell(r.staffName), escapeAttendanceCsvCell(r.role), escapeAttendanceCsvCell(displayValue(r.branchName)),
    escapeAttendanceCsvCell(r.shiftType), escapeAttendanceCsvCell(r.clockIn || '—'), escapeAttendanceCsvCell(r.clockOut || '—'), r.totalHours ?? '—', escapeAttendanceCsvCell(r.status),
  ]);
  const csvContent = '\uFEFF' + [headers.map(escapeAttendanceCsvCell).join(','), ...rows.map((row) => row.join(','))].join('\r\n');
  triggerDownload(new Blob([csvContent], { type: 'text/csv;charset=utf-8' }), `staff-attendance-${selectedDate || 'records'}.csv`);
  toast.success(labels?.csvSuccess ? labels.csvSuccess(records.length) : `Exported ${records.length} staff attendance records to CSV`, { id: 'admin-staff-attendance-csv' });
}

export function downloadStaffAttendanceExcel(records: readonly StaffAttendanceRecord[], selectedDate: string, labels?: AttendanceExportLabels): void {
  const headers = ['Staff Name', 'Role', 'Branch', 'Shift', 'Clock In', 'Clock Out', 'Total Hours', 'Status'];
  const rows = records.map((r) => [r.staffName, r.role, displayValue(r.branchName), r.shiftType, r.clockIn || '—', r.clockOut || '—', r.totalHours ?? '—', r.status]);
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta http-equiv="content-type" content="text/plain; charset=UTF-8"/><style>table{border-collapse:collapse;width:100%;font-family:sans-serif;font-size:12px;}th{background-color:#0f172a;color:#ffffff;font-weight:bold;padding:10px;border:1px solid #1e293b;text-align:left;}td{padding:8px;border:1px solid #cbd5e1;}tr:nth-child(even){background-color:#f8fafc;}</style></head><body><table><thead><tr>${headers.map((h) => `<th>${escapeAttendanceExcelCell(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeAttendanceExcelCell(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
  triggerDownload(new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' }), `staff-attendance-${selectedDate || 'records'}.xls`);
  toast.success(labels?.excelSuccess ? labels.excelSuccess(records.length) : `Exported ${records.length} staff attendance records to Excel (.xls)`, { id: 'admin-staff-attendance-excel' });
}

const localIsoMonth = (d: Date = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export function downloadMonthlyAttendanceRegisterCsv(records: readonly StaffAttendanceRecord[], selectedDate: string, labels?: AttendanceExportLabels): void {
  const currentMonth = selectedDate?.slice(0, 7) || localIsoMonth();
  const headers = ['Staff Code', 'Staff Name', 'Designation', 'Branch', 'Period', 'Date', 'Clock In', 'Clock Out', 'Hours Logged', 'Status'];
  const rows = records.map((stf) => [
    escapeAttendanceCsvCell(safeStaffRef(stf.staffId)), escapeAttendanceCsvCell(stf.staffName), escapeAttendanceCsvCell(stf.role),
    escapeAttendanceCsvCell(displayValue(stf.branchName)), escapeAttendanceCsvCell(currentMonth), escapeAttendanceCsvCell(displayValue(stf.date || selectedDate)),
    escapeAttendanceCsvCell(displayValue(stf.clockIn)), escapeAttendanceCsvCell(displayValue(stf.clockOut)), stf.totalHours ?? 0, escapeAttendanceCsvCell(stf.status),
  ]);
  const csvContent = '\uFEFF' + [headers.map(escapeAttendanceCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  triggerDownload(new Blob([csvContent], { type: 'text/csv;charset=utf-8' }), `monthly-attendance-register-${currentMonth}.csv`);
  toast.success(labels?.monthlyCsvSuccess ? labels.monthlyCsvSuccess(records.length, currentMonth) : `Exported Monthly Attendance Register (${records.length} rows, ${currentMonth}) to CSV`, { id: 'admin-staff-attendance-monthly-csv' });
}

export function downloadMonthlyAttendanceRegisterExcel(records: readonly StaffAttendanceRecord[], selectedDate: string, labels?: AttendanceExportLabels): void {
  const currentMonth = selectedDate?.slice(0, 7) || localIsoMonth();
  const tableRows = records.map((stf) => {
    const branchLabel = escapeAttendanceExcelCell(displayValue(stf.branchName));
    const hoursLabel = stf.totalHours != null ? `${escapeAttendanceExcelCell(stf.totalHours)} hrs` : '—';
    return `<tr><td style="padding:6px;border:1px solid #ccc;font-family:monospace;">${escapeAttendanceExcelCell(safeStaffRef(stf.staffId))}</td><td style="padding:6px;border:1px solid #ccc;font-weight:bold;">${escapeAttendanceExcelCell(stf.staffName)}</td><td style="padding:6px;border:1px solid #ccc;">${escapeAttendanceExcelCell(stf.role)}</td><td style="padding:6px;border:1px solid #ccc;">${branchLabel}</td><td style="padding:6px;border:1px solid #ccc;">${escapeAttendanceExcelCell(displayValue(stf.date || selectedDate))}</td><td style="padding:6px;border:1px solid #ccc;">${escapeAttendanceExcelCell(displayValue(stf.clockIn))}</td><td style="padding:6px;border:1px solid #ccc;">${escapeAttendanceExcelCell(displayValue(stf.clockOut))}</td><td style="padding:6px;border:1px solid #ccc;text-align:center;">${hoursLabel}</td><td style="padding:6px;border:1px solid #ccc;text-align:center;font-weight:bold;">${escapeAttendanceExcelCell(stf.status)}</td></tr>`;
  }).join('');
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta http-equiv="content-type" content="text/plain; charset=UTF-8"/><title>Monthly Staff Attendance Register</title><style>table{border-collapse:collapse;font-family:sans-serif;font-size:11px;}th{background-color:#0f172a;color:#ffffff;padding:6px;border:1px solid #334155;}td{padding:4px;border:1px solid #cbd5e1;}</style></head><body><h2>Staff Attendance Register Export</h2><p>Period: ${escapeAttendanceExcelCell(currentMonth)} | Total Records: ${records.length} | Generated: ${escapeAttendanceExcelCell(new Date().toLocaleString())}</p><table><thead><tr><th>Staff Code</th><th>Name</th><th>Role</th><th>Branch</th><th>Date</th><th>Clock In</th><th>Clock Out</th><th>Hours Logged</th><th>Status</th></tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
  triggerDownload(new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' }), `monthly-attendance-register-${currentMonth}.xls`);
  toast.success(labels?.monthlyExcelSuccess ? labels.monthlyExcelSuccess(records.length, currentMonth) : `Exported Monthly Attendance Register (${records.length} rows, ${currentMonth}) to Excel (.xls)`, { id: 'admin-staff-attendance-monthly-excel' });
}

export function printStaffAttendanceRoster(records: readonly StaffAttendanceRecord[], selectedDate: string, attendanceRatePercent: number): void {
  if (typeof window === 'undefined') return;
  const printWindow = window.open('', '_blank', 'width=900,height=700');
  if (!printWindow) { window.print(); return; }
  printWindow.opener = null;
  const dateStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const rowsHtml = records.map((r) => {
    const badgeKey = String(r.status || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    return `<tr><td><strong>${escapeAttendanceHtml(r.staffName)}</strong></td><td>${escapeAttendanceHtml(r.role)}</td><td>${escapeAttendanceHtml(displayValue(r.branchName))}</td><td>${escapeAttendanceHtml(r.shiftType)}</td><td>${escapeAttendanceHtml(r.clockIn || '—')}</td><td>${escapeAttendanceHtml(r.clockOut || '—')}</td><td>${r.totalHours != null ? `${escapeAttendanceHtml(r.totalHours)} hrs` : '—'}</td><td><span class="badge badge-${badgeKey}">${escapeAttendanceHtml(r.status)}</span></td></tr>`;
  }).join('');
  const html = `<!DOCTYPE html><html><head><title>Library Management - Staff Attendance Log</title><style>@page{size:landscape;margin:10mm;}body{font-family:system-ui,-apple-system,sans-serif;color:#0f172a;margin:0;padding:15px;}.header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:12px;}.title{font-size:18px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;}.subtitle{font-size:12px;color:#64748b;margin-top:2px;}.meta{font-size:11px;text-align:right;color:#475569;}table{width:100%;border-collapse:collapse;font-size:11px;}th{background-color:#f1f5f9;color:#0f172a;text-align:left;padding:6px;border:1px solid #cbd5e1;font-weight:700;text-transform:uppercase;font-size:10px;}td{padding:6px;border:1px solid #e2e8f0;}tr:nth-child(even){background-color:#f8fafc;}.badge{display:inline-block;padding:2px 6px;border-radius:4px;font-size:9px;font-weight:600;text-transform:uppercase;}.badge-present{background:#dcfce7;color:#15803d;}.badge-late{background:#fef3c7;color:#b45309;}.badge-absent{background:#fee2e2;color:#b91c1c;}.badge-on_leave{background:#e0e7ff;color:#4338ca;}.footer{margin-top:14px;font-size:10px;color:#94a3b8;display:flex;justify-content:space-between;border-top:1px solid #e2e8f0;padding-top:6px;}</style></head><body><div class="header"><div><div class="title">Library Management · Staff Daily Attendance Record</div><div class="subtitle">Operational Date: ${escapeAttendanceHtml(selectedDate)} · Total Staff Records: ${records.length}</div></div><div class="meta"><div><strong>Generated:</strong> ${escapeAttendanceHtml(dateStr)}</div><div><strong>Rate:</strong> ${attendanceRatePercent}% Present</div></div></div><table><thead><tr><th>Staff Name</th><th>Designation / Role</th><th>Branch</th><th>Shift</th><th>Punch In</th><th>Punch Out</th><th>Hours</th><th>Status</th></tr></thead><tbody>${rowsHtml}</tbody></table><div class="footer"><span>Smart Library Staff Operations</span><span>Page 1 of 1</span></div><script>window.onload=function(){window.print();};</script></body></html>`;
  printWindow.document.open?.();
  printWindow.document.write(html);
  printWindow.document.close();
}
