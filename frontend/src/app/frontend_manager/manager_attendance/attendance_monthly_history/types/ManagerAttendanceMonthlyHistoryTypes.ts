// RESPONSIBILITY: Domain TypeScript types for manager monthly attendance history.

import type { ManagerAttendanceMonthlyHistorySearchParams } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryMainTypes';

export type Student = {
  id: string;
  smartId: string;
  name: string;
  initials: string;
  shift: string;
  consecutiveAbsent: number;
  status: 'present' | 'absent' | 'late' | null;
  inTime: string;
  outTime: string;
  seat?: string;
  isOverstay?: boolean;
  overstayMinutes?: number;
  shiftEnd?: string;
  monthlySummary?: StudentMonthlyAttendanceSummary;
};

export type AttendanceMonthlyHistoryMonthStatus = 'present' | 'absent' | 'late' | 'holiday' | 'leave';

export type AttendanceMonthlyHistoryStatusFilter = 'all' | 'present' | 'absent' | 'late' | 'leave';

export interface AttendanceMonthlyHistoryDayRecord {
  dayNumber: number;
  dateStr: string;
  dayOfWeek: string;
  isSunday: boolean;
  status: AttendanceMonthlyHistoryMonthStatus;
  inTime: string;
  outTime: string;
  studyHours: number;
  verificationMethod: string;
}

export interface StudentMonthlyAttendanceSummary {
  studentId: string;
  studentName: string;
  smartId: string;
  memberStatus?: string;
  shift: string;
  seat: string;
  month: string;
  monthLabel: string;
  totalDays: number;
  totalWorkingDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  holidayDays: number;
  leaveDays?: number;
  attendanceRate: number;
  totalStudyHours: number;
  dailyLogs: AttendanceMonthlyHistoryDayRecord[];
}

export interface ManagerAttendanceMonthlyHistoryQueryParams {
  month?: string;
  startDate?: string;
  endDate?: string;
  branchId?: string;
  memberId?: string;
  smartId?: string;
  page?: number;
  limit?: number;
}

export interface ManagerAttendanceMonthlyHistoryCsvExport {
  filename: string;
  csv: string;
  count: number;
  totalMatching?: number;
  truncated?: boolean;
}

export type ManagerAttendanceMonthlyHistoryErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'EXPORT_FAILED'
  | 'LOAD_FAILED';

export type ManagerAttendanceMonthlyHistoryPageProps = {
  searchParams?: Promise<ManagerAttendanceMonthlyHistorySearchParams>;
};

export interface ManagerAttendanceMonthlyHistoryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}
