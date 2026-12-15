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

export type AttendanceMonthlyHistoryMonthStatus = 'present' | 'absent' | 'late' | 'holiday';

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
  attendanceRate: number;
  totalStudyHours: number;
  dailyLogs: AttendanceMonthlyHistoryDayRecord[];
}

export type ManagerAttendanceMonthlyHistoryPageProps = {
  searchParams?: Promise<ManagerAttendanceMonthlyHistorySearchParams>;
};

export interface ManagerAttendanceMonthlyHistoryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}
