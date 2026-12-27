// RESPONSIBILITY: Domain contracts for manager fines and payments.
// FLOW: ManagerFinanceFinesPaymentsCommandController | ManagerFinanceFinesPaymentsQueryController | ManagerFinanceFinesPaymentsRepository | ManagerFinanceFinesPaymentsService -> manager-finance-fines-payments.domain.ts

export interface ManagerFinanceFineDomain {
  id: string;
  branchId: string;
  memberId: string;
  smartId: string;
  studentName: string;
  phone: string | null;
  email: string | null;
  planName: string | null;
  paymentId: string | null;
  receiptNumber: string | null;
  txnId: string | null;
  paymentMode: string | null;
  collectedBy: string | null;
  fineType: string;
  amountMinor: number;
  waivedMinor: number;
  paidMinor: number;
  currency: string;
  daysOverdue: number;
  dueDate: string | null;
  waiveReason: string | null;
  status: string;
  paidAt: string | null;
  addToRenewal?: boolean;
}
