// RESPONSIBILITY: Domain contracts for manager absentee report.
// FLOW: ManagerAttendanceAbsenteeReportCommandController | ManagerAttendanceAbsenteeReportQueryController | ManagerAttendanceAbsenteeReportRepository | ManagerAttendanceAbsenteeReportService -> manager-attendance-absentee-report.domain.ts

export interface ManagerAbsenteeReportRowDomain {
  memberId: string;
  branchId: string;
  name: string;
  smartId: string;
  shift: string;
  daysAbsent: number;
  lastSeen: string;
  parentPhone: string | null;
  parentEmail?: string | null;
  parentNotified: boolean;
  excused?: boolean;
  leaveReason?: string | null;
  leaveDuration?: string | null;
}
