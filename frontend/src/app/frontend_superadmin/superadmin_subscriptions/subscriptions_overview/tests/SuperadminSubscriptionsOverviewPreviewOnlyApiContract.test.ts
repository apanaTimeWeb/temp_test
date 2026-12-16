// RESPONSIBILITY: Live API contract & schema verification for subscriptions_overview.
// FLOW: Test runner -> SuperadminSubscriptionsOverviewPreviewOnlyApiContract.test.ts -> assertions

import { describe, expect, it } from 'vitest';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/config/superadmin_subscriptions_overview.url_config';
import {
  SubscriptionOverviewHistoryItemSchema,
  SubscriptionOverviewSummarySchema,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';

describe('superadmin_subscriptions/subscriptions_overview live API contract', () => {
  it('exposes verified backend subscription endpoints', () => {
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.list).toBe('/api/v1/superadmin/subscriptions/overview');
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.summary).toBe('/api/v1/superadmin/subscriptions/overview/summary');
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.plansCatalog).toBe('/api/v1/superadmin/subscriptions/overview/plans');
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.actions).toBe('/api/v1/superadmin/subscriptions/overview/actions');
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.create).toBe('/api/v1/superadmin/subscriptions/overview');
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.detail('sub-1')).toBe('/api/v1/superadmin/subscriptions/overview/sub-1');
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.history('sub-1')).toBe('/api/v1/superadmin/subscriptions/overview/sub-1/history');
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.update('sub-1')).toBe('/api/v1/superadmin/subscriptions/overview/sub-1');
  });

  it('validates summary KPIs and history audit entries with Zod', () => {
    const parsedSummary = SubscriptionOverviewSummarySchema.safeParse({
      totalSubscriptions: 4,
      activeCount: 2,
      trialCount: 1,
      pastDueCount: 0,
      gracePeriodCount: 1,
      suspendedCount: 0,
      cancelledOrExpiredCount: 0,
      totalMrr: 16500,
      totalArr: 198000,
    });
    expect(parsedSummary.success).toBe(true);

    const parsedHistory = SubscriptionOverviewHistoryItemSchema.safeParse({
      id: 'h-1',
      occurredAt: '2026-12-16T00:00:00.000Z',
      operation: 'SUBSCRIPTION_CREATED',
      actorId: 'superadmin-1',
    });
    expect(parsedHistory.success).toBe(true);
  });
});
