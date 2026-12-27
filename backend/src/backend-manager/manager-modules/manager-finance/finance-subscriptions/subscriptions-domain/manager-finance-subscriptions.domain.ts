// RESPONSIBILITY: Domain contracts for manager member subscriptions.
// FLOW: ManagerFinanceSubscriptionsCommandController | ManagerFinanceSubscriptionsQueryController | ManagerFinanceSubscriptionsRepository | ManagerFinanceSubscriptionsService -> manager-finance-subscriptions.domain.ts

export interface ManagerFinanceSubscriptionDomain {
  id: string;
  branchId: string;
  memberId: string;
  smartId: string;
  studentName: string;
  planId: string;
  planName: string;
  planDurationDays?: number;
  planPriceMinor?: number;
  shiftName: string;
  startDate: string;
  endDate: string;
  baseAmountMinor: number;
  discountMinor: number;
  totalAmountMinor: number;
  paidAmountMinor: number;
  dueAmountMinor: number;
  currency: string;
  status: string;
  memberStatus?: string;
}
