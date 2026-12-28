import { z } from 'zod';

export const ManagerFinanceSubscriptionItemSchema = z.object({
  id: z.union([z.number(), z.string()]),
  branchId: z.string().nullable().optional(),
  memberId: z.string().nullable().optional(),
  studentName: z.string().nullable().optional(),
  smartId: z.string().nullable().optional(),
  planId: z.string().nullable().optional(),
  plan: z.string().nullable().optional(),
  planName: z.string().nullable().optional(),
  planDurationDays: z.coerce.number().optional(),
  planPriceMinor: z.coerce.number().optional(),
  shift: z.string().nullable().optional(),
  shiftName: z.string().nullable().optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  daysLeft: z.coerce.number().optional(),
  base: z.coerce.number().optional(),
  baseAmountMinor: z.coerce.number().optional(),
  discount: z.coerce.number().optional(),
  discountMinor: z.coerce.number().optional(),
  total: z.coerce.number().optional(),
  totalAmountMinor: z.coerce.number().optional(),
  paid: z.coerce.number().optional(),
  paidAmountMinor: z.coerce.number().optional(),
  due: z.coerce.number().optional(),
  dueAmountMinor: z.coerce.number().optional(),
  currency: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  memberStatus: z.string().nullable().optional(),
}).strict();

export const ManagerFinanceSubscriptionsListSchema = z.union([
  z.array(ManagerFinanceSubscriptionItemSchema),
  z.object({ items: z.array(ManagerFinanceSubscriptionItemSchema) }).strict(),
]);

export const ManagerFinanceSubscriptionOptionsSchema = z.object({
  plans: z.array(z.object({
    id: z.string(),
    name: z.string(),
    durationDays: z.coerce.number(),
    priceMinor: z.coerce.number(),
    comparePriceMinor: z.coerce.number().nullable().optional(),
    applicableShiftIds: z.array(z.string()).optional(),
    shiftSelectionMode: z.string().optional(),
    currency: z.string(),
    branchApplicability: z.string().nullable().optional(),
    shiftRatesMinor: z.record(z.string(), z.coerce.number()).nullable().optional(),
  }).strict()),
  shifts: z.array(z.object({
    id: z.string(),
    name: z.string(),
    monthlyPriceMinor: z.coerce.number().optional(),
  }).strict()),
}).strict();

export type ManagerFinanceSubscriptionOptions = z.infer<typeof ManagerFinanceSubscriptionOptionsSchema>;
