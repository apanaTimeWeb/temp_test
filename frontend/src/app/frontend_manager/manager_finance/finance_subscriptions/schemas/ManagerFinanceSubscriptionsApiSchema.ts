import { z } from 'zod';

export const ManagerFinanceSubscriptionItemSchema = z.object({
  id: z.union([z.number(), z.string()]),
  studentName: z.string().optional(),
  smartId: z.string().optional(),
  plan: z.string().optional(),
  planName: z.string().optional(),
  shift: z.string().optional(),
  shiftName: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  daysLeft: z.number().optional(),
  base: z.number().optional(),
  baseAmountMinor: z.number().optional(),
  discount: z.number().optional(),
  discountMinor: z.number().optional(),
  total: z.number().optional(),
  totalAmountMinor: z.number().optional(),
  paid: z.number().optional(),
  paidAmountMinor: z.number().optional(),
  due: z.number().optional(),
  dueAmountMinor: z.number().optional(),
  status: z.string().optional(),
}).passthrough();

export const ManagerFinanceSubscriptionsListSchema = z.union([
  z.array(ManagerFinanceSubscriptionItemSchema),
  z.object({ items: z.array(ManagerFinanceSubscriptionItemSchema) }).passthrough(),
]);
