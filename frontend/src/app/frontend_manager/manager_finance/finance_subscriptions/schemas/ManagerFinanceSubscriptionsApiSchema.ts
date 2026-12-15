import { z } from 'zod';

export const ManagerFinanceSubscriptionItemSchema = z.object({
  id: z.union([z.number(), z.string()]),
  studentName: z.string().nullable().optional(),
  smartId: z.string().nullable().optional(),
  plan: z.string().nullable().optional(),
  planName: z.string().nullable().optional(),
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
  status: z.string().nullable().optional(),
}).passthrough();

export const ManagerFinanceSubscriptionsListSchema = z.union([
  z.array(ManagerFinanceSubscriptionItemSchema),
  z.object({ items: z.array(ManagerFinanceSubscriptionItemSchema) }).passthrough(),
]);
