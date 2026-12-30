import { z } from 'zod';

export const ManagerMembersNewAdmissionBranchInfoSchema = z.object({
  branchId: z.string().min(1),
  branchName: z.string().nullable().optional(),
});

export const ManagerMembersNewAdmissionOptionsSchema = z.object({
  plans: z.array(z.object({
    id: z.string().min(1),
    name: z.string(),
    priceMinor: z.coerce.number(),
    comparePriceMinor: z.coerce.number().nullable().optional().default(null),
    durationDays: z.coerce.number(),
    durationLabel: z.string().optional().default(''),
    shiftRatesMinor: z.record(z.string(), z.coerce.number()).nullable().optional().default(null),
    applicableShiftIds: z.array(z.string()).optional().default([]),
    shiftSelectionMode: z.enum(['ALL_SHIFTS', 'ANY_ONE', 'ALL_COMBO', 'ANY_SUBSET']).optional().default('ALL_SHIFTS'),
  })).default([]),
  shifts: z.array(z.object({
    id: z.string().min(1),
    name: z.string(),
    startTime: z.string().optional().default(''),
    endTime: z.string().optional().default(''),
    capacity: z.coerce.number().optional().default(0),
    monthlyPriceMinor: z.coerce.number().optional().default(0),
  })).default([]),
  availableSeats: z.array(z.object({
    id: z.string().min(1),
    seatCode: z.string(),
    zoneLabel: z.string().nullable().optional(),
    shiftId: z.string().nullable().optional(),
    occupiedShiftIds: z.array(z.string()).optional().default([]),
  })).default([]),
  availableLockers: z.array(z.object({
    id: z.string().min(1),
    lockerCode: z.string(),
    keyNumber: z.string().nullable().optional(),
    monthlyRentMinor: z.string().nullable().optional(),
  })).default([]),
  referrers: z.array(z.object({
    id: z.string().min(1),
    memberCode: z.string(),
    name: z.string(),
  })).optional().default([]),
  lockerPolicy: z.object({
    monthlyRentMinor: z.coerce.number(),
    securityDepositMinor: z.coerce.number(),
  }).nullable().optional().default(null),
  pricingRules: z.object({
    multiShiftDiscountPercent: z.coerce.number().optional().default(0),
    durationTiers: z.array(z.object({
      id: z.string().optional().default(''),
      name: z.string().optional().default(''),
      months: z.coerce.number().optional().default(1),
      discountPercent: z.coerce.number().optional().default(0),
    })).optional().default([]),
    reservedSeatMonthlyFee: z.coerce.number().optional().default(0),
    defaultRegistrationFee: z.coerce.number().optional().default(0),
    defaultSecurityDeposit: z.coerce.number().optional().default(0),
    lockerMonthlyFee: z.coerce.number().optional().default(0),
  }).nullable().optional().default(null),
});

export const ManagerMembersNewAdmissionCouponValidationSchema = z.object({
  couponId: z.string().min(1),
  code: z.string().min(1),
  discountType: z.enum(['FLAT', 'PERCENT']),
  discountValue: z.coerce.number(),
  discountMinor: z.coerce.number(),
  currency: z.string().optional().default('INR'),
  branchApplicability: z.string().nullable().optional().default(null),
  validUntil: z.string(),
});

export const ManagerMembersNewAdmissionCreateResponseSchema = z.object({
  id: z.string().optional(),
  smartId: z.string().optional(),
  memberCode: z.string().optional(),
});

export const ManagerMembersNewAdmissionEnquiryPrefillSchema = z.object({
  id: z.string().min(1),
  branchId: z.string().optional(),
  name: z.string().default(''),
  phone: z.string().default(''),
  preferredShift: z.string().nullable().optional().default(null),
  notes: z.string().nullable().optional().default(null),
  status: z.string().optional().default('NEW'),
});
