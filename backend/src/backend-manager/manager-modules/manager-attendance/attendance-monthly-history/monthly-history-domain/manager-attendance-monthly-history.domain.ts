// RESPONSIBILITY: Domain contracts for manager monthly attendance history matching StudentMonthlyAttendanceSummary.
// FLOW: ManagerAttendanceMonthlyHistoryQueryController | ManagerAttendanceMonthlyHistoryRepository | ManagerAttendanceMonthlyHistoryService -> manager-attendance-monthly-history.domain.ts

export interface ManagerAttendanceMonthlyDayDomain {
  dayNumber: number;
  dateStr: string;
  dayOfWeek: string;
  isSunday: boolean;
  status: 'present' | 'absent' | 'late' | 'holiday' | 'leave';
  inTime: string;
  outTime: string;
  studyHours: number;
  verificationMethod: string;
}

export interface ManagerStudentMonthlyAttendanceDomain {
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
  dailyLogs: ManagerAttendanceMonthlyDayDomain[];
}
