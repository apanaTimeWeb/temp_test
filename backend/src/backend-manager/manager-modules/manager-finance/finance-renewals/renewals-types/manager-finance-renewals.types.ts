// RESPONSIBILITY: Internal TypeScript contracts for renewals actor scope, filters, SQL rows, and write inputs.
// FLOW: controllers | services | repositories | mappers -> manager-finance-renewals.types.ts

import type { ManagerRenewalsPaymentMode } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';

export interface ManagerRenewalsActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerRenewalsListFilters {
  readonly branchId?: string;
  readonly daysAhead: number;
  readonly filter?: string;
  readonly search?: string;
  readonly plan?: string;
  readonly shift?: string;
  readonly due?: string;
  readonly dateFrom?: string;
  readonly dateTo?: string;
  readonly page?: number;
  readonly limit?: number;
  readonly businessDate: string;
}

export interface ManagerRenewalSqlRow {
  readonly id: string;
  readonly branchId: string;
  readonly smartId: string | null;
  readonly name: string;
  readonly phone: string | null;
  readonly planId: string | null;
  readonly planName: string;
  readonly planPriceMinorText: string;
  readonly dueFeeMinorText: string;
  readonly shiftId?: string | null;
  readonly shiftName: string;
  readonly shiftMonthlyPriceMinorText?: string | null;
  readonly seatCode: string;
  readonly expiryDate: string;
  readonly lastPaymentDate: string | null;
  readonly daysLeft: number | string;
  readonly status: string;
  readonly isSeatReleased: boolean;
  readonly currency: string;
}

export interface ManagerRenewMemberWriteInput {
  readonly planId?: string;
  readonly manualMode?: boolean;
  readonly durationDays?: number;
  readonly amountPaidMinor: number;
  readonly discountMinor: number;
  readonly couponCode?: string;
  readonly paymentMode: ManagerRenewalsPaymentMode;
  readonly remark: string;
  readonly businessDate: string;
  readonly fineIds?: readonly string[];
}
