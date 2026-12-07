// RESPONSIBILITY: Domain contracts for manager absentee report.
export interface ManagerAbsenteeReportRowDomain {
  memberId: string;
  branchId: string;
  name: string;
  smartId: string;
  shift: string;
  daysAbsent: number;
  lastSeen: string;
  parentPhone: string | null;
  parentNotified: boolean;
}
