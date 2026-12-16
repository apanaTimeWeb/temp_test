// RESPONSIBILITY: Zod runtime schemas for subscriptions_active_subscribers.
// FLOW: API & form boundaries -> SuperadminSubscriptionsActiveSubscribersSchema -> typed DTOs

import { z } from 'zod';

export const ActiveSubscriberPaymentStatusSchema = z.enum(['Paid', 'Due Soon', 'Overdue']);
export const ActiveSubscriberCycleSchema = z.enum(['Monthly', 'Yearly']);

export const ActiveSubscriberRecordSchema = z.object({
  id: z.string().min(1),
  tenant: z.string().min(1),
  plan: z.string().min(1),
  cycle: ActiveSubscriberCycleSchema,
  mrr: z.coerce.number().nonnegative(),
  status: ActiveSubscriberPaymentStatusSchema,
  phone: z.string().optional(),
  email: z.string().optional(),
  billingContact: z.string().optional(),
  renewalDate: z.string().optional(),
});

export const ActiveSubscribersSummarySchema = z.object({
  totalSubscribers: z.coerce.number().int().nonnegative().default(0),
  paidCount: z.coerce.number().int().nonnegative().default(0),
  dueSoonCount: z.coerce.number().int().nonnegative().default(0),
  overdueCount: z.coerce.number().int().nonnegative().default(0),
  totalMrr: z.coerce.number().nonnegative().default(0),
  overdueMrr: z.coerce.number().nonnegative().default(0),
  whatsappReachableCount: z.coerce.number().int().nonnegative().default(0),
});

export const ActiveSubscribersListPayloadSchema = z.object({
  items: z.array(ActiveSubscriberRecordSchema).default([]),
  total: z.coerce.number().int().nonnegative().default(0),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).default(10),
  summary: ActiveSubscribersSummarySchema.optional(),
  generatedAt: z.string().optional(),
});

export const BulkWhatsappDispatchRequestSchema = z.object({
  subscriberIds: z.array(z.string().trim().min(1)).min(1).max(200),
  templateKey: z.string().trim().min(1).max(80),
  message: z.string().trim().min(1).max(1000),
  includeOverdueOnly: z.boolean().default(false),
});

export const BulkWhatsappDispatchResponseSchema = z.object({
  batchId: z.string().min(1),
  dispatchedCount: z.coerce.number().int().nonnegative(),
  skippedCount: z.coerce.number().int().nonnegative(),
  eligibleIds: z.array(z.string()).default([]),
});

export type ActiveSubscriberRecordDto = z.infer<typeof ActiveSubscriberRecordSchema>;
export type ActiveSubscribersSummaryDto = z.infer<typeof ActiveSubscribersSummarySchema>;
export type ActiveSubscribersListPayloadDto = z.infer<typeof ActiveSubscribersListPayloadSchema>;
export type BulkWhatsappDispatchRequestDto = z.infer<typeof BulkWhatsappDispatchRequestSchema>;
export type BulkWhatsappDispatchResponseDto = z.infer<typeof BulkWhatsappDispatchResponseSchema>;
