// RESPONSIBILITY: Pure mappers for staff attendance records, roster slots, and leave requests.
// FLOW: AdminStaffAttendanceRepository | AdminStaffAttendanceRepositoryBase -> admin-staff-attendance.mapper.ts -> mapped output

import type {
  AdminStaffAttendanceRecordDomain,
  AdminStaffAttendanceStatus,
  AdminStaffLeaveRequestDomain,
  AdminStaffLeaveStatus,
  AdminStaffLeaveType,
  AdminStaffRosterSlotDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';

export interface AdminStaffAttendanceSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  branch_name?: string | null;
  staff_id: string;
  staff_name?: string | null;
  staff_role?: string | null;
  attendance_date: string;
  shift_name: string | null;
  shift_type: string | null;
  shift_timing: string | null;
  total_hours: string;
  status: string;
  check_in_at: Date | string | null;
  check_out_at: Date | string | null;
  regularization_note: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface AdminStaffRosterSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  branch_name?: string | null;
  staff_id: string;
  staff_name?: string | null;
  staff_role?: string | null;
  shift_type: string;
  timing: string;
  days_active: string[];
  created_at: Date | string;
  updated_at: Date | string;
}

export interface AdminStaffLeaveSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  branch_name?: string | null;
  staff_id: string;
  staff_name?: string | null;
  staff_role?: string | null;
  from_date: string;
  to_date: string;
  leave_type: string;
  days_count: number;
  reason: string;
  status: string;
  created_at: Date | string;
  updated_at: Date | string;
}

export function mapAttendanceRow(row: AdminStaffAttendanceSqlRow): AdminStaffAttendanceRecordDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    ...(row.branch_name !== undefined ? { branchName: row.branch_name } : {}),
    staffId: row.staff_id,
    staffName: row.staff_name ?? null,
    ...(row.staff_role !== undefined ? { role: row.staff_role } : {}),
    attendanceDate: String(row.attendance_date).slice(0, 10),
    shiftName: row.shift_name,
    shiftType: row.shift_type,
    shiftTiming: row.shift_timing,
    totalHours: String(row.total_hours ?? '0'),
    status: row.status as AdminStaffAttendanceStatus,
    checkInAt: row.check_in_at ? (row.check_in_at instanceof Date ? row.check_in_at.toISOString() : String(row.check_in_at)) : null,
    checkOutAt: row.check_out_at ? (row.check_out_at instanceof Date ? row.check_out_at.toISOString() : String(row.check_out_at)) : null,
    regularizationNote: row.regularization_note,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export function mapRosterRow(row: AdminStaffRosterSqlRow): AdminStaffRosterSlotDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    ...(row.branch_name !== undefined ? { branchName: row.branch_name } : {}),
    staffId: row.staff_id,
    staffName: row.staff_name ?? null,
    ...(row.staff_role !== undefined ? { role: row.staff_role } : {}),
    shiftType: row.shift_type,
    timing: row.timing,
    daysActive: Array.isArray(row.days_active) ? row.days_active : [],
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export function mapLeaveRow(row: AdminStaffLeaveSqlRow): AdminStaffLeaveRequestDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    ...(row.branch_name !== undefined ? { branchName: row.branch_name } : {}),
    staffId: row.staff_id,
    staffName: row.staff_name ?? null,
    ...(row.staff_role !== undefined ? { role: row.staff_role } : {}),
    fromDate: String(row.from_date).slice(0, 10),
    toDate: String(row.to_date).slice(0, 10),
    leaveType: row.leave_type as AdminStaffLeaveType,
    daysCount: Number(row.days_count ?? 1),
    reason: row.reason,
    status: row.status as AdminStaffLeaveStatus,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}
