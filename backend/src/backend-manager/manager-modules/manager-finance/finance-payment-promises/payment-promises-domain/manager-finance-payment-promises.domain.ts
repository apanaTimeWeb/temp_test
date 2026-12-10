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
  timesChanged: number;
  status: string;
  fulfilledDate: string | null;
  notes: string | null;
}
