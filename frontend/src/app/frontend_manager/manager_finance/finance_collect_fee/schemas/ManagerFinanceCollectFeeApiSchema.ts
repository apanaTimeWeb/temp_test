import { z } from 'zod';

export const ManagerFinanceCollectFeeStudentLookupItemSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  memberId: z.union([z.string(), z.number()]).optional(),
  branchId: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  fullName: z.string().nullable().optional(),
  studentName: z.string().nullable().optional(),
  smartId: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  dueFeeMinor: z.coerce.number().nullable().optional(),
  dueAmountMinor: z.coerce.number().nullable().optional(),
  dueAmount: z.coerce.number().nullable().optional(),
  totalPaidMinor: z.coerce.number().nullable().optional(),
  feeStatus: z.string().nullable().optional(),
  currency: z.string().nullable().optional(),
  plan: z.string().nullable().optional(),
  planName: z.string().nullable().optional(),
  shift: z.string().nullable().optional(),
  shiftName: z.string().nullable().optional(),
  seat: z.string().nullable().optional(),
  seatNumber: z.string().nullable().optional(),
  validUpto: z.string().nullable().optional(),
  expiryDate: z.string().nullable().optional(),
}).strict();

export const ManagerFinanceCollectFeeLookupResponseSchema = z.union([
  z.array(ManagerFinanceCollectFeeStudentLookupItemSchema),
  z.object({ data: z.array(ManagerFinanceCollectFeeStudentLookupItemSchema) }).strict(),
]);

export const ManagerFinanceCollectFeeSubmitResponseSchema = z.object({
  id: z.string().optional(),
  paymentId: z.string().optional(),
  receiptNumber: z.string().optional(),
  memberId: z.string().optional(),
  amountMinor: z.coerce.number().optional(),
  lateFeeMinor: z.coerce.number().optional(),
  discountMinor: z.coerce.number().optional(),
  couponCode: z.string().nullable().optional(),
  currency: z.string().optional(),
  mode: z.string().optional(),
  remainingDueMinor: z.coerce.number().optional(),
  feeStatus: z.string().optional(),
  paymentDate: z.string().optional(),
  promiseId: z.string().nullable().optional(),
}).strict();

export const ManagerFinanceCollectFeeStudentPlanSchema = z.object({
  studentId: z.string(),
  smartId: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  planId: z.string().nullable().optional(),
  planName: z.string().nullable().optional(),
  planPriceMinor: z.coerce.number().optional(),
  planDurationDays: z.coerce.number().int().positive().nullable().optional(),
  dueFeeMinor: z.coerce.number().optional(),
  openFineMinor: z.coerce.number().optional(),
  lockerRentMinor: z.coerce.number().nonnegative().optional(),
  currency: z.string().nullable().optional(),
  expiryDate: z.string().nullable().optional(),
}).strict();

export const ManagerFinanceCollectFeePaymentModesSchema = z.array(z.string());

export const ManagerFinanceCollectFeeCouponValidationSchema = z.object({
  couponId: z.string().min(1),
  code: z.string().min(1),
  discountType: z.enum(['FLAT', 'PERCENT']),
  discountValue: z.coerce.number().nonnegative(),
  discountMinor: z.coerce.number().nonnegative(),
  currency: z.string().optional().default('INR'),
  branchApplicability: z.string().nullable().optional(),
  validUntil: z.string().optional(),
}).strict();
