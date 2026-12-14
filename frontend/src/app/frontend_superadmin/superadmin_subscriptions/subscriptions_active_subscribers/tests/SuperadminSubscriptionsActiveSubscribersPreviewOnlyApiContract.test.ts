import { describe, expect, it } from 'vitest';
import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.api';
import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/config/superadmin_subscriptions_active_subscribers.url_config';

describe('superadmin_subscriptions/subscriptions_active_subscribers live API contract', () => {
  it('exposes verified backend active-subscribers endpoints', () => {
    expect(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API.list).toBe('/api/v1/superadmin/subscriptions/active-subscribers');
    expect(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API.whatsappDispatch).toBe(
      '/api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch',
    );
  });
});
