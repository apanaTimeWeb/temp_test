// RESPONSIBILITY: Domain contracts for manager fee collection.
// FLOW: ManagerFinanceCollectFeeCommandController | ManagerFinanceCollectFeeQueryController | ManagerFinanceCollectFeeRepository | ManagerFinanceCollectFeeService -> manager-finance-collect-fee.domain.ts

export interface ManagerCollectFeeLookupItemDomain {
  id: string;
  smartId: string;
  name: string;
  phone: string;
  branchId: string;
  planName: string | null;
  shiftName: string | null;
  seatNumber: string | null;
  validUpto: string | null;
  status: string;
  dueFeeMinor: number;
  totalPaidMinor: number;
  currency: string;
  feeStatus: string;
}

export interface ManagerCollectFeeStudentPlanDomain {
  studentId: string;
  smartId: string;
  name: string;
  planId: string | null;
  planName: string | null;
  planPriceMinor: number;
  planDurationDays?: number | null;
  dueFeeMinor: number;
  openFineMinor: number;
  lockerRentMinor?: number;
  currency: string;
  expiryDate: string | null;
}

export interface ManagerCollectFeeCouponValidationDomain {
  couponId: string;
  code: string;
  discountType: 'FLAT' | 'PERCENT';
  discountValue: number;
  discountMinor: number;
  currency: string;
  branchApplicability: string | null;
  validUntil: string;
}

export interface ManagerCollectFeeReceiptDomain {
  paymentId: string;
  receiptNumber: string;
  memberId: string;
  amountMinor: number;
  lateFeeMinor: number;
  discountMinor?: number;
  couponCode?: string | null;
  currency: string;
  mode: string;
  paymentDate: string;
  remainingDueMinor: number;
  feeStatus: string;
  promiseId?: string | null;
}
