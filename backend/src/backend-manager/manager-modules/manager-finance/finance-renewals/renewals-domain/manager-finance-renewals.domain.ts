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
  shiftName: string;
  seatCode: string;
  expiryDate: string;
  daysLeft: number;
  status: string;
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
