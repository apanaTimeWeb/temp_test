// RESPONSIBILITY: Internal TypeScript contracts for subscriptions actor scope, filters, SQL rows, and writes.
// FLOW: controllers | services | repositories | mappers -> manager-finance-subscriptions.types.ts

import type {
  ManagerSubscriptionPaymentMode,
  ManagerSubscriptionStatus,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';

export interface ManagerSubscriptionActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerSubscriptionListFilters {
  readonly branchId?: string;
  readonly memberId?: string;
  readonly status?: ManagerSubscriptionStatus;
  readonly search?: string;
  readonly plan?: string;
  readonly shift?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerSubscriptionSqlRow {
  readonly id: string;
  readonly branchId: string;
  readonly memberId: string;
  readonly smartId: string | null;
  readonly studentName: string;
  readonly planId: string | null;
  readonly planName: string;
  readonly planDurationDays?: number | string | null;
  readonly planPriceMinorText?: string | null;
  readonly shiftName: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly baseAmountMinorText: string;
  readonly discountMinorText: string;
  readonly totalAmountMinorText: string;
  readonly paidAmountMinorText: string;
  readonly dueAmountMinorText: string;
  readonly currency: string;
  readonly status: string;
  readonly memberStatus?: string | null;
}

export interface ManagerSubscriptionOptionsDomain {
  readonly plans: ReadonlyArray<{
    id: string;
    name: string;
    durationDays: number;
    priceMinor: number;
    comparePriceMinor?: number | null;
    applicableShiftIds?: string[];
    shiftSelectionMode?: string;
    currency: string;
    branchApplicability: string | null;
    shiftRatesMinor?: Record<string, number> | null;
  }>;
  readonly shifts: ReadonlyArray<{ id: string; name: string; monthlyPriceMinor?: number }>;
}

export interface ManagerSubscriptionLockedRow {
  readonly id: string;
  readonly branch_id: string;
  readonly member_id: string;
  readonly plan_id: string | null;
  readonly shift_id: string | null;
  readonly end_date: string;
  readonly currency: string;
  readonly status: ManagerSubscriptionStatus;
}

export interface ManagerSubscriptionCancelInput {
  readonly reason: string;
  readonly businessDate: string;
}

export interface ManagerSubscriptionRenewInput {
  readonly months: number;
  readonly amountPaidMinor: number;
  readonly discountMinor: number;
  readonly paymentMode: ManagerSubscriptionPaymentMode;
  readonly referenceNo: string | null;
  readonly couponCode?: string | null;
  readonly businessDate: string;
}

export interface ManagerSubscriptionUpgradeInput {
  readonly targetPlanId?: string;
  readonly targetShiftId?: string;
  readonly newPlanName: string;
  readonly newShiftName: string;
  readonly netPayableMinor: number;
  readonly paymentMode: ManagerSubscriptionPaymentMode;
  readonly businessDate: string;
}
