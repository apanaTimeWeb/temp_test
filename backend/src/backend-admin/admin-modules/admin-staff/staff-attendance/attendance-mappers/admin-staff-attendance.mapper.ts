// RESPONSIBILITY: Pure mappers, date-only formatter, calendar validator, and PG error extractor for staff attendance.
// FLOW: read/write repositories | service -> admin-staff-attendance.mapper.ts -> domain models

import { ADMIN_STAFF_ATTENDANCE_DATE_RE } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-constants/admin-staff-attendance.constants.js';

import type {
  AdminStaffAttendanceRecordDomain,
  AdminStaffAttendanceStatus,
  AdminStaffLeaveRequestDomain,
  AdminStaffLeaveStatus,
  AdminStaffLeaveType,
  AdminStaffRosterSlotDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';

interface BaseStaffSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  branch_name?: string | null;
  staff_id: string;
  staff_name?: string | null;
  staff_code?: string | null;
  staff_role?: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface AdminStaffAttendanceSqlRow extends BaseStaffSqlRow {
  attendance_date: Date | string;
  shift_name: string | null;
  shift_type: string | null;
  shift_timing: string | null;
  total_hours: string;
  status: string;
  check_in_at: Date | string | null;
  check_out_at: Date | string | null;
  regularization_note: string | null;
}

export interface AdminStaffRosterSqlRow extends BaseStaffSqlRow {
  shift_type: string;
  timing: string;
  days_active: string[];
}

export interface AdminStaffLeaveSqlRow extends BaseStaffSqlRow {
  from_date: Date | string;
  to_date: Date | string;
  leave_type: string;
  days_count: number;
  reason: string;
  status: string;
}

const toIso = (v: Date | string): string => (v instanceof Date ? v.toISOString() : String(v));

export function formatAttendanceDateOnly(value: Date | string): string {
  if (value instanceof Date) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }
  return String(value).slice(0, 10);
}

export function isValidAttendanceCalendarDate(dateStr: string): boolean {
  if (!ADMIN_STAFF_ATTENDANCE_DATE_RE.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d!));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m! - 1 && dt.getUTCDate() === d;
}

export function extractAttendancePgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  return rec.driverError && typeof rec.driverError.code === 'string' ? rec.driverError.code : undefined;
}

function mapBase(row: BaseStaffSqlRow) {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    ...(row.branch_name !== undefined ? { branchName: row.branch_name } : {}),
    staffId: row.staff_id,
    staffName: row.staff_name ?? null,
    ...(row.staff_code !== undefined ? { staffCode: row.staff_code } : {}),
    ...(row.staff_role !== undefined ? { role: row.staff_role } : {}),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

export function mapAttendanceRow(row: AdminStaffAttendanceSqlRow): AdminStaffAttendanceRecordDomain {
  return {
    ...mapBase(row), attendanceDate: formatAttendanceDateOnly(row.attendance_date),
    shiftName: row.shift_name, shiftType: row.shift_type, shiftTiming: row.shift_timing,
    totalHours: String(row.total_hours ?? '0'), status: row.status as AdminStaffAttendanceStatus,
    checkInAt: row.check_in_at ? toIso(row.check_in_at) : null, checkOutAt: row.check_out_at ? toIso(row.check_out_at) : null,
    regularizationNote: row.regularization_note,
  };
}

export function mapRosterRow(row: AdminStaffRosterSqlRow): AdminStaffRosterSlotDomain {
  return { ...mapBase(row), shiftType: row.shift_type, timing: row.timing, daysActive: Array.isArray(row.days_active) ? row.days_active : [] };
}

export function mapLeaveRow(row: AdminStaffLeaveSqlRow): AdminStaffLeaveRequestDomain {
  return {
    ...mapBase(row),
    fromDate: formatAttendanceDateOnly(row.from_date),
    toDate: formatAttendanceDateOnly(row.to_date),
    leaveType: row.leave_type as AdminStaffLeaveType,
    daysCount: Number(row.days_count ?? 1),
    reason: row.reason,
    status: row.status as AdminStaffLeaveStatus,
  };
}
