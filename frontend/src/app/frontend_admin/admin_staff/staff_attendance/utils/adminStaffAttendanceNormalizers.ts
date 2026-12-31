import type {
  StaffAttendanceRecord,
  StaffLeaveRequest,
  StaffRosterSlot,
} from '@/app/frontend_admin/admin_staff/staff_attendance/schemas/AdminStaffAttendanceSchema';
import { displayValue } from '@/lib/display_value';

function formatClockDisplay(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const trimmed = value.trim();
  // Convert full ISO timestamps (UTC `Z` or explicit offset) to local wall-clock HH:mm (no raw UTC slicing!).
  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      const hh = String(parsed.getHours()).padStart(2, '0');
      const mm = String(parsed.getMinutes()).padStart(2, '0');
      return `${hh}:${mm}`;
    }
    const isoMatch = /^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})/.exec(trimmed);
    if (isoMatch?.[1]) return isoMatch[1];
  }
  return trimmed;
}

function parseHours(raw: Record<string, unknown>): number | null {
  if (typeof raw.totalHours === 'number' && Number.isFinite(raw.totalHours)) return raw.totalHours;
  if (typeof raw.totalHours === 'string' && raw.totalHours.trim()) {
    const parsed = Number(raw.totalHours);
    if (Number.isFinite(parsed)) return parsed;
  }
  if (typeof raw.totalMinutes === 'number' && Number.isFinite(raw.totalMinutes)) {
    return Number((raw.totalMinutes / 60).toFixed(2));
  }
  return null;
}

export function normalizeAttendance(rows: Array<Record<string, unknown>>): StaffAttendanceRecord[] {
  return rows.map((raw) => ({
    id: String(raw.id ?? ''),
    staffId: String(raw.staffId ?? ''),
    staffName: displayValue(raw.staffName),
    role: displayValue(raw.role),
    avatarUrl: typeof raw.avatarUrl === 'string' ? raw.avatarUrl : undefined,
    branchId: String(raw.branchId ?? ''),
    branchName: displayValue(raw.branchName),
    shiftType: (typeof raw.shiftType === 'string' && raw.shiftType.trim() ? raw.shiftType.trim().toUpperCase() : 'UNASSIGNED') as StaffAttendanceRecord['shiftType'],
    shiftName: typeof raw.shiftName === 'string' && raw.shiftName.trim() ? raw.shiftName.trim() : undefined,
    shiftTiming: String(raw.shiftTiming ?? ''),
    date: String(raw.date ?? raw.attendanceDate ?? '').slice(0, 10),
    clockIn: formatClockDisplay(raw.clockIn ?? raw.checkInAt ?? raw.clockInAt),
    clockOut: formatClockDisplay(raw.clockOut ?? raw.checkOutAt ?? raw.clockOutAt),
    totalHours: parseHours(raw),
    status: (typeof raw.status === 'string' && raw.status.trim() ? raw.status.trim().toUpperCase() : 'UNKNOWN') as StaffAttendanceRecord['status'],
    notes: typeof raw.notes === 'string' ? raw.notes : typeof raw.regularizationNote === 'string' ? raw.regularizationNote : undefined,
  }));
}

export function normalizeRoster(rows: Array<Record<string, unknown>>): StaffRosterSlot[] {
  return rows.map((r) => ({
    id: String(r.id ?? ''),
    staffId: String(r.staffId ?? ''),
    staffName: displayValue(r.staffName),
    role: displayValue(r.role),
    branchId: String(r.branchId ?? ''),
    branchName: displayValue(r.branchName),
    shiftType: (typeof r.shiftType === 'string' && r.shiftType.trim() ? r.shiftType.trim().toUpperCase() : 'UNASSIGNED') as StaffRosterSlot['shiftType'],
    timing: String(r.timing ?? r.shiftTiming ?? ''),
    daysActive: Array.isArray(r.daysActive) ? r.daysActive.map(String) : [],
  }));
}

export function normalizeLeaves(rows: Array<Record<string, unknown>>): StaffLeaveRequest[] {
  return rows.map((r) => ({
    id: String(r.id ?? ''),
    staffId: String(r.staffId ?? ''),
    staffName: displayValue(r.staffName),
    role: displayValue(r.role),
    branchId: String(r.branchId ?? ''),
    branchName: displayValue(r.branchName),
    leaveType: (r.leaveType as StaffLeaveRequest['leaveType']) ?? 'CASUAL',
    startDate: String(r.startDate ?? r.fromDate ?? '').slice(0, 10),
    endDate: String(r.endDate ?? r.toDate ?? '').slice(0, 10),
    daysCount: Number(r.daysCount ?? 1),
    reason: String(r.reason ?? ''),
    status: (r.status as StaffLeaveRequest['status']) ?? 'PENDING',
  }));
}
