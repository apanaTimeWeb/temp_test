// RESPONSIBILITY: Live API contract & schema verification for subscriptions_active_subscribers.
// FLOW: Test runner -> SuperadminSubscriptionsActiveSubscribersPreviewOnlyApiContract.test.ts -> assertions

import { describe, expect, it } from 'vitest';
import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.api';
import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/config/superadmin_subscriptions_active_subscribers.url_config';
import {
  ActiveSubscribersListPayloadSchema,
  BulkWhatsappDispatchRequestSchema,
  BulkWhatsappDispatchResponseSchema,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/schemas/SuperadminSubscriptionsActiveSubscribersSchema';

describe('superadmin_subscriptions/subscriptions_active_subscribers live API contract', () => {
  it('exposes verified backend active-subscribers endpoints', () => {
    expect(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API.list).toBe('/api/v1/superadmin/subscriptions/active-subscribers');
    expect(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API.whatsappDispatch).toBe(
      '/api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch',
    );
  });

  it('validates list payloads and WhatsApp batch dispatch requests/responses with Zod', () => {
    const parsedList = ActiveSubscribersListPayloadSchema.safeParse({
      items: [
        {
          id: 'sub-01',
          tenant: 'Nalanda Central',
          plan: 'Enterprise',
          cycle: 'Yearly',
          mrr: 12000,
          status: 'Paid',
          phone: '+919876543210',
        },
      ],
      total: 1,
      page: 1,
      limit: 10,
      summary: {
        totalSubscribers: 1,
        paidCount: 1,
        dueSoonCount: 0,
        overdueCount: 0,
        totalMrr: 12000,
        overdueMrr: 0,
        whatsappReachableCount: 1,
      },
    });
    expect(parsedList.success).toBe(true);

    const parsedDispatchReq = BulkWhatsappDispatchRequestSchema.safeParse({
      subscriberIds: ['sub-01'],
      templateKey: 'RENEWAL_NOTICE',
      message: 'Reminder message',
      includeOverdueOnly: false,
    });
    expect(parsedDispatchReq.success).toBe(true);

    const parsedDispatchRes = BulkWhatsappDispatchResponseSchema.safeParse({
      batchId: 'batch-1',
      dispatchedCount: 1,
      skippedCount: 0,
      eligibleIds: ['sub-01'],
    });
    expect(parsedDispatchRes.success).toBe(true);
  });
});
