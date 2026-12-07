// RESPONSIBILITY: Domain contracts for manager payment promises.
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
