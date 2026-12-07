// RESPONSIBILITY: Domain contracts for manager daily attendance records.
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
}
