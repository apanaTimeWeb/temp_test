import type {
  StaffAttendanceRecord,
  StaffLeaveRequest,
  StaffRosterSlot,
} from '@/app/frontend_admin/admin_staff/staff_attendance/schemas/AdminStaffAttendanceSchema';

export function normalizeAttendance(rows: Array<Record<string, unknown>>): StaffAttendanceRecord[] {
  return rows.map((raw) => {
    const totalMins = typeof raw.totalMinutes === 'number' ? raw.totalMinutes : null;
    return {
      id: String(raw.id ?? ''),
      staffId: String(raw.staffId ?? ''),
      staffName: String(raw.staffName ?? 'Staff Member'),
      role: String(raw.role ?? 'STAFF'),
      avatarUrl: typeof raw.avatarUrl === 'string' ? raw.avatarUrl : undefined,
      branchId: String(raw.branchId ?? ''),
      branchName: String(raw.branchName ?? 'Main Branch'),
      shiftType: (raw.shiftType as StaffAttendanceRecord['shiftType']) ?? 'MORNING',
      shiftTiming: String(raw.shiftTiming ?? ''),
      date: String(raw.date ?? raw.attendanceDate ?? ''),
      clockIn: (raw.clockIn ?? raw.clockInAt ?? null) as string | null,
      clockOut: (raw.clockOut ?? raw.clockOutAt ?? null) as string | null,
      totalHours: typeof raw.totalHours === 'number' ? raw.totalHours : totalMins !== null ? Number((totalMins / 60).toFixed(2)) : null,
      status: (raw.status as StaffAttendanceRecord['status']) ?? 'PRESENT',
      notes: typeof raw.notes === 'string' ? raw.notes : undefined,
    };
  });
}

export function normalizeRoster(rows: Array<Record<string, unknown>>): StaffRosterSlot[] {
  return rows.map((r) => ({
    id: String(r.id ?? ''),
    staffId: String(r.staffId ?? ''),
    staffName: String(r.staffName ?? 'Staff Member'),
    role: String(r.role ?? 'STAFF'),
    branchId: String(r.branchId ?? ''),
    branchName: String(r.branchName ?? 'Main Branch'),
    shiftType: (r.shiftType as StaffRosterSlot['shiftType']) ?? 'MORNING',
    timing: String(r.timing ?? r.shiftTiming ?? ''),
    daysActive: Array.isArray(r.daysActive) ? r.daysActive.map(String) : [],
  }));
}

export function normalizeLeaves(rows: Array<Record<string, unknown>>): StaffLeaveRequest[] {
  return rows.map((r) => ({
    id: String(r.id ?? ''),
    staffId: String(r.staffId ?? ''),
    staffName: String(r.staffName ?? 'Staff Member'),
    role: String(r.role ?? 'STAFF'),
    branchId: String(r.branchId ?? ''),
    branchName: String(r.branchName ?? 'Main Branch'),
    leaveType: (r.leaveType as StaffLeaveRequest['leaveType']) ?? 'CASUAL',
    startDate: String(r.startDate ?? '').slice(0, 10),
    endDate: String(r.endDate ?? '').slice(0, 10),
    daysCount: Number(r.daysCount ?? 1),
    reason: String(r.reason ?? ''),
    status: (r.status as StaffLeaveRequest['status']) ?? 'PENDING',
  }));
}
