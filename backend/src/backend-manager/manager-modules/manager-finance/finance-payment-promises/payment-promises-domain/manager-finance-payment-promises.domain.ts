// RESPONSIBILITY: Domain contracts for manager payment promises.
// FLOW: ManagerFinancePaymentPromisesCommandController | ManagerFinancePaymentPromisesQueryController | ManagerFinancePaymentPromisesRepository | ManagerFinancePaymentPromisesService -> manager-finance-payment-promises.domain.ts

export interface ManagerFinancePaymentPromiseDomain {
  id: string;
  branchId: string;
  memberId: string;
  smartId: string;
  studentName: string;
  phone: string;
  promisedAmountMinor: number;
  currency: string;
  expectedDate: string;
  daysUntilDue: number;
  timesChanged: number;
  status: string;
  fulfilledDate: string | null;
  notes: string | null;
}

export interface ManagerFinancePaymentPromiseCandidateDomain {
  id: string;
  smartId: string;
  name: string;
  phone: string | null;
  seat: string | null;
  status: string;
  dueFeeMinor: number;
}
