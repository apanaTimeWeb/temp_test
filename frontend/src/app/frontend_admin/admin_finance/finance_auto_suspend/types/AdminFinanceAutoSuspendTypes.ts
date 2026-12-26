export interface AdminFinanceAutoSuspendConfig {
  enabled?: boolean;
  daysBeforeSuspend: number;
  maxConsecutiveAbsentDays?: number;
  releaseSeatOnSuspend?: boolean;
  currentlySuspended: number;
  autoRestoredThisMonth: number;
  manualRestores: number;
}

export interface AdminFinanceAutoSuspendSuspendedStudent {
  id: number;
  memberUuid?: string;
  studentId: number;
  studentName: string;
  smartId: string;
  seat: string;
  shift: string;
  daysOverdue: number;
  suspendedSince: string;
  phone?: string;
  duesAmount: number;
  currency?: string;
  planName: string;
  branchId?: string;
  branch: string;
}

export type SuspendSortField =
  | 'studentName'
  | 'seat'
  | 'shift'
  | 'daysOverdue'
  | 'suspendedSince'
  | 'duesAmount';
