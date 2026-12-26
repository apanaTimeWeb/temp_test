// RESPONSIBILITY: Autonomous constants and types for manager-attendance/attendance-staff (Rules 7, 64, 95).
// FLOW: ManagerAttendanceStaff controllers | service | repository

export const MANAGER_ATTENDANCE_STAFF_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const MANAGER_ATTENDANCE_STAFF_MAX_LIMIT = 100;
export const MANAGER_ATTENDANCE_STAFF_MAX_LEAVE_DAYS = 60;
export const MANAGER_ATTENDANCE_STAFF_ORG_ROLES = new Set(['ADMIN', 'OWNER', 'SUPER_ADMIN', 'SUPERADMIN']);

export const MANAGER_ATTENDANCE_STAFF_STATUSES = ['PRESENT', 'LATE', 'ABSENT', 'ON_LEAVE'] as const;
export type ManagerStaffAttendanceStatus = (typeof MANAGER_ATTENDANCE_STAFF_STATUSES)[number];

export const MANAGER_ATTENDANCE_STAFF_LEAVE_TYPES = ['CASUAL', 'SICK', 'VACATION', 'EMERGENCY', 'UNPAID'] as const;
export type ManagerStaffLeaveType = (typeof MANAGER_ATTENDANCE_STAFF_LEAVE_TYPES)[number];

export const MANAGER_ATTENDANCE_STAFF_EVENTS = {
  MARKED: 'ADMIN.STAFF_ATTENDANCE.MARKED',
  LEAVE_REQUESTED: 'ADMIN.STAFF_ATTENDANCE.LEAVE_REQUESTED',
} as const;

export const MANAGER_ATTENDANCE_STAFF_RATE_TIERS = {
  READ: 'MANAGER_READ_STANDARD',
  WRITE: 'MANAGER_WRITE_STANDARD',
} as const;

export interface ManagerStaffRosterItem {
  readonly id: string;
  readonly staffCode: string | null;
  readonly name: string;
  readonly roleLabel: string;
  readonly status: string;
  readonly shiftType?: string | null;
  readonly shiftTiming?: string | null;
  readonly daysActive?: readonly string[];
}

export interface ManagerStaffAttendanceRecord {
  readonly id: string;
  readonly staffId: string;
  readonly staffName: string;
  readonly attendanceDate: string;
  readonly status: ManagerStaffAttendanceStatus;
  readonly checkInAt: string | null;
  readonly checkOutAt: string | null;
  readonly totalHours: string;
  readonly shiftName: string | null;
  readonly note: string | null;
}

export interface ManagerStaffLeaveRecord {
  readonly id: string;
  readonly staffId: string;
  readonly staffName: string;
  readonly fromDate: string;
  readonly toDate: string;
  readonly leaveType: string;
  readonly daysCount: number;
  readonly reason: string;
  readonly status: string;
}

export interface ManagerStaffAttendanceActor {
  readonly actorId?: string;
  readonly branchId?: string;
  readonly actorRole?: string;
  readonly roles?: readonly string[];
}

export interface ManagerStaffPagedResult<T> {
  readonly items: T[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}
