/** Module-local component props and UI/state types for attendance_daily. */
import type { ManagerAttendanceDailySearchParams } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyMainTypes';
import type { ReactNode } from 'react';

export type ManagerAttendanceDailySampleAttendanceStudent = {
  id: string;
  branchId?: string;
  smartId: string;
  name: string;
  initials: string;
  shift: string;
  consecutiveAbsent: number;
  status: 'present' | 'absent' | 'late' | null;
  inTime: string;
  outTime: string;
  phone?: string;
  seat?: string;
  isOverstay?: boolean;
  overstayMinutes?: number;
  shiftEnd?: string;
  isTurnoverVerified?: boolean;
  turnoverVerifiedAt?: string | null;
};

export type ManagerAttendanceDailyEmptyStateProps = {
  children: ReactNode;
  className?: string;
  testId?: string;
};

export type Student = ManagerAttendanceDailySampleAttendanceStudent;
export type AttStatus = Student['status'];
export type AttendanceDailyStatus = ManagerAttendanceDailySampleAttendanceStudent['status'];
export type AttendanceDailyTimeField = 'inTime' | 'outTime';
export type ManagerAttendanceDailyTimeField = 'inTime' | 'outTime';

export interface ManagerAttendanceDailyStudentRowProps {
  student: ManagerAttendanceDailySampleAttendanceStudent;
  onStatusChange: (id: string, status: AttendanceDailyStatus) => void;
  onFieldChange: (id: string, field: AttendanceDailyTimeField, value: string) => void;
  onMarkOut?: (student: Student) => void;
  onSendAlert?: (student: Student) => void;
  onEvictOverstay?: (student: Student) => void;
  onViewHistory?: (student: Student) => void;
}

export type ManagerAttendanceDailyPageProps = {
  searchParams?: Promise<ManagerAttendanceDailySearchParams>;
};

export interface ManagerAttendanceDailyTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export interface ManagerAttendanceDailyQueryParams {
  branchId?: string;
  date?: string;
  shiftId?: string;
  status?: string;
  page?: number;
  limit?: number;
}
