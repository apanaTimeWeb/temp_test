// RESPONSIBILITY: Domain contracts for manager membership renewals.
// FLOW: ManagerFinanceRenewalsCommandController | ManagerFinanceRenewalsQueryController | ManagerFinanceRenewalsRepository | ManagerFinanceRenewalsService -> manager-finance-renewals.domain.ts

export interface ManagerFinanceRenewalRowDomain {
  id: string;
  branchId: string;
  smartId: string;
  name: string;
  phone: string;
  planId: string | null;
  planName: string;
  planPriceMinor: number;
  dueFeeMinor: number;
  shiftId?: string | null;
  shiftName: string;
  shiftMonthlyPriceMinor?: number;
  seatCode: string;
  expiryDate: string;
  lastPaymentDate: string | null;
  daysLeft: number;
  status: string;
  isSeatReleased: boolean;
  currency: string;
}

export interface ManagerFinanceRenewalResultDomain {
  memberId: string;
  newExpiryDate: string;
  receiptNumber: string;
  amountPaidMinor: number;
  dueFeeMinor: number;
  status: string;
}

export interface ManagerFinanceRenewalReleaseSeatResultDomain {
  releasedCount: number;
  releasedIds: string[];
}
