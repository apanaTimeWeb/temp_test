// RESPONSIBILITY: Domain contracts for manager new member admission and admission options.
// FLOW: ManagerMembersNewAdmissionCommandController | ManagerMembersNewAdmissionQueryController | ManagerMembersNewAdmissionRepository | ManagerMembersNewAdmissionRepositoryBase | +1 more -> manager-members-new-admission.domain.ts

export interface ManagerNewAdmissionCouponValidationDomain {
  couponId: string;
  code: string;
  discountType: 'FLAT' | 'PERCENT';
  discountValue: number;
  discountMinor: number;
  currency: string;
  branchApplicability: string | null;
  validUntil: string;
}

export interface ManagerNewAdmissionMemberDomain {
  id: string;
  smartId: string;
  name: string;
  phone: string;
  email: string | null;
  branchId: string;
  shiftId: string | null;
  seatId: string | null;
  lockerId: string | null;
  planId: string | null;
  status: string;
  feeStatus: string;
  joinDate: string;
  expiryDate: string | null;
  totalPaidMinor: number;
  dueFeeMinor: number;
  currency: string;
}

export interface ManagerNewAdmissionPricingRulesDomain {
  multiShiftDiscountPercent: number;
  durationTiers: Array<{ id: string; name: string; months: number; discountPercent: number }>;
  reservedSeatMonthlyFee: number;
  defaultRegistrationFee: number;
  defaultSecurityDeposit: number;
  lockerMonthlyFee: number;
}

export interface ManagerNewAdmissionOptionsDomain {
  plans: Array<{
    id: string;
    name: string;
    priceMinor: number;
    comparePriceMinor?: number | null;
    durationDays: number;
    durationLabel: string;
    shiftRatesMinor?: Record<string, number> | null;
    applicableShiftIds?: string[];
    shiftSelectionMode?: 'ALL_SHIFTS' | 'ANY_ONE' | 'ALL_COMBO' | 'ANY_SUBSET';
  }>;
  shifts: Array<{ id: string; name: string; startTime: string; endTime: string; capacity: number; monthlyPriceMinor: number }>;
  availableSeats: Array<{ id: string; seatCode: string; zoneLabel: string | null; shiftId: string | null; occupiedShiftIds?: string[] }>;
  availableLockers: Array<{ id: string; lockerCode: string; keyNumber: string | null; monthlyRentMinor?: string | null }>;
  referrers: Array<{ id: string; memberCode: string; name: string }>;
  lockerPolicy: { monthlyRentMinor: number; securityDepositMinor: number } | null;
  pricingRules?: ManagerNewAdmissionPricingRulesDomain | null;
}

export interface ManagerNewAdmissionEnquiryPrefillDomain {
  id: string;
  branchId: string;
  name: string;
  phone: string;
  preferredShift: string | null;
  notes: string | null;
  status: string;
}
