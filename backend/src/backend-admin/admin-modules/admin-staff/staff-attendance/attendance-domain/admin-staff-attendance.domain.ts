// RESPONSIBILITY: Pure domain models for staff attendance records, weekly roster slots, and leave requests.
// FLOW: AdminStaffAttendanceCommandController | AdminStaffAttendanceMarkDto | AdminStaffAttendanceQueryController | AdminStaffAttendanceRepository | +4 more -> admin-staff-attendance.domain.ts

export type AdminStaffAttendanceStatus = 'PRESENT' | 'LATE' | 'ABSENT' | 'ON_LEAVE';
export type AdminStaffLeaveType = 'CASUAL' | 'SICK' | 'VACATION' | 'EMERGENCY' | 'UNPAID';
export type AdminStaffLeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface AdminStaffAttendanceRecordDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName?: string | null;
  readonly staffId: string;
  readonly staffName: string | null;
  readonly staffCode?: string | null;
  readonly role?: string | null;
  readonly attendanceDate: string;
  readonly shiftName: string | null;
  readonly shiftType: string | null;
  readonly shiftTiming: string | null;
  readonly totalHours: string;
  readonly status: AdminStaffAttendanceStatus;
  readonly checkInAt: string | null;
  readonly checkOutAt: string | null;
  readonly regularizationNote: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AdminStaffRosterSlotDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName?: string | null;
  readonly staffId: string;
  readonly staffName: string | null;
  readonly staffCode?: string | null;
  readonly role?: string | null;
  readonly shiftType: string;
  readonly timing: string;
  readonly daysActive: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AdminStaffLeaveRequestDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName?: string | null;
  readonly staffId: string;
  readonly staffName: string | null;
  readonly staffCode?: string | null;
  readonly role?: string | null;
  readonly fromDate: string;
  readonly toDate: string;
  readonly leaveType: AdminStaffLeaveType;
  readonly daysCount: number;
  readonly reason: string;
  readonly status: AdminStaffLeaveStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AdminStaffAttendanceStaffOptionDomain {
  readonly id: string;
  readonly branchId: string;
  readonly name: string;
  readonly staffCode: string | null;
  readonly roleLabel: string | null;
}

export interface AdminStaffAttendanceShiftOptionDomain {
  readonly id: string;
  readonly branchId: string;
  readonly name: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly timing: string;
  readonly active: boolean;
}
