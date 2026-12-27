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
  hasActivePaymentPromise?: boolean;
  reason: string;
}

export interface ManagerFinanceAutoSuspendConfigDomain {
  daysBeforeSuspend: number;
  currentlySuspended: number;
  autoRestoredThisMonth: number;
  manualRestores: number;
  maxConsecutiveAbsentDays?: number;
  releaseSeatOnSuspend?: boolean;
  sendWhatsappWarning?: boolean;
  ruleEnabled?: boolean;
}

export interface ManagerFinanceAutoSuspendListPayloadDomain {
  items: ManagerFinanceAutoSuspendItemDomain[];
  config: ManagerFinanceAutoSuspendConfigDomain;
}

export interface ManagerFinanceAutoSuspendKioskCheckResultDomain {
  memberId: string;
  allowed: boolean;
  reason: string;
  status: string;
  daysOverdue: number;
  hasActivePaymentPromise: boolean;
  suspendedSince: string | null;
  isBlacklisted: boolean;
}
