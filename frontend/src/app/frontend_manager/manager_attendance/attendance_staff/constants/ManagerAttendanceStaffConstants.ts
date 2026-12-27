// RESPONSIBILITY: Canonical constants, status/leave enums, and types for manager attendance_staff.

import { StatusCodes } from 'http-status-codes';

export const STAFF_ATTENDANCE_TIMEZONE = 'Asia/Kolkata';
export const STAFF_ATTENDANCE_PAGE_LIMIT = 100;
export const STAFF_ATTENDANCE_MAX_PAGES = 20;
export const STAFF_LEAVE_MAX_DAYS = 60;

export const STAFF_ATTENDANCE_HTTP = {
  OK: StatusCodes.OK,
  CREATED: StatusCodes.CREATED,
  CONFLICT: StatusCodes.CONFLICT,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
} as const;

export const STAFF_ATTENDANCE_STATUSES = ['PRESENT', 'LATE', 'ABSENT', 'ON_LEAVE'] as const;
export type ManagerStaffAttendanceStatus = (typeof STAFF_ATTENDANCE_STATUSES)[number];

export const STAFF_LEAVE_TYPES = ['CASUAL', 'SICK', 'VACATION', 'EMERGENCY', 'UNPAID'] as const;
export type ManagerStaffLeaveType = (typeof STAFF_LEAVE_TYPES)[number];

export interface ManagerStaffTenantScope {
  readonly tenantId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string | null;
}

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
  readonly leaveType: ManagerStaffLeaveType | string;
  readonly daysCount: number;
  readonly reason: string;
  readonly status: string;
}
