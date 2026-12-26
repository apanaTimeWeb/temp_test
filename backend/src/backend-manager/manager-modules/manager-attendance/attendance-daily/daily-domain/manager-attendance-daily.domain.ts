// RESPONSIBILITY: Domain contracts for manager daily attendance records.
// FLOW: ManagerAttendanceDailyCommandController | ManagerAttendanceDailyQueryController | ManagerAttendanceDailyRepository | ManagerAttendanceDailyService -> manager-attendance-daily.domain.ts

export interface ManagerAttendanceDailyRecordDomain {
  id: string;
  branchId: string;
  memberId: string;
  smartId: string;
  studentName: string;
  shift: string;
  seat: string;
  attendanceDate: string;
  status: string;
  inTime: string | null;
  outTime: string | null;
  checkInMethod: string | null;
  isOverstay: boolean;
  overstayMinutes: number;
  excused: boolean;
  leaveReason: string | null;
  phone?: string | null;
  consecutiveAbsentDays?: number;
  shiftEnd?: string | null;
  isTurnoverVerified?: boolean;
  turnoverVerifiedAt?: string | null;
  businessDate?: string;
  businessTime?: string;
}
