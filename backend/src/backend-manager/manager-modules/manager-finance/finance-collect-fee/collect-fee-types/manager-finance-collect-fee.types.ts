// RESPONSIBILITY: Internal TypeScript contracts for fee collection actor scope, SQL rows, and write inputs.
// FLOW: controllers | services | repositories | mappers -> manager-finance-collect-fee.types.ts

import type { ManagerCollectFeePaymentMode } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';

export interface ManagerCollectFeeActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerCollectFeeLookupFilters {
  readonly q?: string;
  readonly branchId?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerCollectFeeLookupRow {
  readonly id: string;
  readonly smartId: string | null;
  readonly name: string;
  readonly phone: string | null;
  readonly branchId: string;
  readonly planName: string | null;
  readonly shiftName: string;
  readonly seatNumber: string;
  readonly validUpto: string | null;
  readonly status: string;
  readonly dueFeeMinorText: string;
  readonly totalPaidMinorText: string;
  readonly currency: string;
  readonly feeStatus: string;
}

export interface ManagerCollectFeeStudentPlanRow {
  readonly studentId: string;
  readonly smartId: string | null;
  readonly name: string;
  readonly branchId: string;
  readonly planId: string | null;
  readonly planName: string | null;
  readonly planPriceMinorText: string;
  readonly planDurationDays?: number | null;
  readonly dueFeeMinorText: string;
  readonly openFineMinorText?: string;
  readonly lockerRentMinor?: number | null;
  readonly currency: string;
  readonly expiryDate: string | null;
}

export interface ManagerCollectFeeCouponRow {
  readonly id: string;
  readonly code: string;
  readonly discount_type: 'FLAT' | 'PERCENT';
  readonly discount_value: number | string;
  readonly currency: string;
  readonly used_count: number | string;
  readonly max_uses: number | string;
  readonly valid_from?: string | null;
  readonly valid_until: string;
  readonly branch_applicability: string | null;
  readonly status: string;
  readonly is_expired: boolean;
  readonly is_not_yet_valid?: boolean;
}

export interface ManagerCollectFeeLockedMemberRow {
  readonly id: string;
  readonly branch_id: string;
  readonly status?: string;
  readonly phone?: string | null;
  readonly plan_id?: string | null;
  readonly shift_id?: string | null;
  readonly locker_id?: string | null;
  readonly expiry_date?: string | null;
  readonly plan_name?: string | null;
  readonly plan_price_minor_text?: string | null;
  readonly plan_duration_days?: number | null;
  readonly shift_name?: string | null;
  readonly due_fee_minor_text: string;
  readonly total_paid_minor_text: string;
  readonly currency: string;
  readonly revision: number | string;
}

export interface ManagerCollectFeeWriteInput {
  readonly memberId: string;
  readonly amountMinor: number;
  readonly lateFeeMinor: number;
  readonly mode: ManagerCollectFeePaymentMode;
  readonly couponId?: string;
  readonly couponCode?: string;
  readonly promiseId?: string;
  readonly txnId?: string;
  readonly receivedBy: string;
  readonly remark: string;
  readonly businessDate: string;
  readonly billingMonth?: string;
  readonly monthsToRenew?: number;
  readonly collectionType?: 'monthly' | 'dues' | 'fine' | 'partial' | 'locker';
  readonly periodStart?: string;
  readonly periodEnd?: string;
  readonly targetAmountMinor?: number;
  readonly promisedDate?: string;
  readonly compositeItems?: ReadonlyArray<{ id: string; label: string; amountMinor: number; type?: string; category?: string }>;
}
