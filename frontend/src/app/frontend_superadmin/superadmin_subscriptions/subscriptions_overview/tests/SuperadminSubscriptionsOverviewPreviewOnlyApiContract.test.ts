import { describe, expect, it } from 'vitest';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/config/superadmin_subscriptions_overview.url_config';

describe('superadmin_subscriptions/subscriptions_overview live API contract', () => {
  it('exposes verified backend subscription endpoints', () => {
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.list).toBe('/api/v1/superadmin/subscriptions/overview');
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.actions).toBe('/api/v1/superadmin/subscriptions/overview/actions');
  });
});
