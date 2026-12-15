// RESPONSIBILITY: Domain contracts for manager finance auto-suspend queue and actions.
// FLOW: ManagerFinanceAutoSuspendCommandController | ManagerFinanceAutoSuspendQueryController | ManagerFinanceAutoSuspendRepository | ManagerFinanceAutoSuspendService -> manager-finance-auto-suspend.domain.ts

export interface ManagerFinanceAutoSuspendItemDomain {
  id: string;
  branchId: string;
  smartId: string;
  studentName: string;
  phone: string;
  seatCode: string | null;
  shift: string;
  lastPaymentDate: string | null;
  daysOverdue: number;
  suspendedSince: string | null;
  status: string;
  feeStatus: string;
  dueFeeMinor: number;
  consecutiveAbsentDays: number;
  expiryDate: string | null;
  reason: string;
}

export interface ManagerFinanceAutoSuspendConfigDomain {
  daysBeforeSuspend: number;
  currentlySuspended: number;
  autoRestoredThisMonth: number;
  manualRestores: number;
}

export interface ManagerFinanceAutoSuspendListPayloadDomain {
  items: ManagerFinanceAutoSuspendItemDomain[];
  config: ManagerFinanceAutoSuspendConfigDomain;
}
