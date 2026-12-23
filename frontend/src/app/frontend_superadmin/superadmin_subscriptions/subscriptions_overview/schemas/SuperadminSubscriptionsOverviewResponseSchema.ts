// RESPONSIBILITY: Runtime Zod schemas for subscriptions_overview backend API responses.
// FLOW: api.ts / hooks -> SuperadminSubscriptionsOverviewResponseSchema -> typed payloads

import { z } from 'zod';

export const SubscriptionOverviewSummarySchema = z.object({
  totalSubscriptions: z.coerce.number().int().nonnegative().default(0),
  activeCount: z.coerce.number().int().nonnegative().default(0),
  trialCount: z.coerce.number().int().nonnegative().default(0),
  pastDueCount: z.coerce.number().int().nonnegative().default(0),
  gracePeriodCount: z.coerce.number().int().nonnegative().default(0),
  suspendedCount: z.coerce.number().int().nonnegative().default(0),
  cancelledOrExpiredCount: z.coerce.number().int().nonnegative().default(0),
  totalMrr: z.coerce.number().nonnegative().default(0),
  totalArr: z.coerce.number().nonnegative().default(0),
});

export const SubscriptionOverviewHistoryItemSchema = z.object({
  id: z.string().default(''),
  occurredAt: z.string().optional(),
  createdAt: z.string().optional(),
  date: z.string().optional(),
  operation: z.string().optional(),
  action: z.string().optional(),
  eventType: z.string().optional(),
  reason: z.string().nullable().optional(),
  note: z.string().optional(),
  summary: z.string().optional(),
  actorId: z.string().optional(),
  actor: z.string().optional(),
});

export const SubscriptionOverviewPromotionQuoteSchema = z.object({
  promotionId: z.string().min(1),
  code: z.string().min(1),
  description: z.string().nullable().optional().default(null),
  discountKind: z.enum(['FIXED', 'PERCENT']),
  discountAmountMinor: z.string().nullable().optional().default(null),
  discountPercent: z.coerce.number().nullable().optional().default(null),
  computedDiscountRupees: z.coerce.number().nonnegative().default(0),
  effectiveDiscountPercent: z.coerce.number().nonnegative().default(0),
  finalAmountRupees: z.coerce.number().nonnegative().default(0),
  currency: z.string().optional().default('INR'),
  expiresAt: z.string().nullable().optional().default(null),
}).passthrough();

export const BulkWhatsappDispatchRequestSchema = z.object({
  subscriberIds: z.array(z.string().trim().uuid()).min(1).max(200),
  templateKey: z.string().trim().min(1).max(80),
  message: z.string().trim().min(1).max(1000),
  includeOverdueOnly: z.boolean().default(false),
});

export const BulkWhatsappDispatchResponseSchema = z.object({
  batchId: z.string().min(1),
  dispatchedCount: z.coerce.number().int().nonnegative(),
  skippedCount: z.coerce.number().int().nonnegative(),
  eligibleIds: z.array(z.string()).default([]),
  deliveryMode: z.string().optional(),
});

export type SubscriptionOverviewSummaryDto = z.infer<typeof SubscriptionOverviewSummarySchema>;
export type SubscriptionOverviewHistoryItemDto = z.infer<typeof SubscriptionOverviewHistoryItemSchema>;
export type SubscriptionOverviewPromotionQuoteDto = z.infer<typeof SubscriptionOverviewPromotionQuoteSchema>;
export type BulkWhatsappDispatchRequestDto = z.infer<typeof BulkWhatsappDispatchRequestSchema>;
export type BulkWhatsappDispatchResponseDto = z.infer<typeof BulkWhatsappDispatchResponseSchema>;
