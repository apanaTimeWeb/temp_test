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

export type SubscriptionOverviewSummaryDto = z.infer<typeof SubscriptionOverviewSummarySchema>;
export type SubscriptionOverviewHistoryItemDto = z.infer<typeof SubscriptionOverviewHistoryItemSchema>;
