import { describe, expect, it } from 'vitest';
import { SUPERADMIN_PLANS_PROMOTIONS_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api';
import { SUPERADMIN_PLANS_PROMOTIONS_API } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/config/superadmin_plans_promotions.url_config';

describe('superadmin_plans/plans_promotions live API contract', () => {
  it('exposes verified backend endpoints and enables network calls', () => {
    expect(SUPERADMIN_PLANS_PROMOTIONS_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_PLANS_PROMOTIONS_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_PLANS_PROMOTIONS_API.list).toBe('/api/v1/superadmin/plans/promotions');
    expect(SUPERADMIN_PLANS_PROMOTIONS_API.create).toBe('/api/v1/superadmin/plans/promotions');
    expect(SUPERADMIN_PLANS_PROMOTIONS_API.detail('promo-1')).toBe('/api/v1/superadmin/plans/promotions/promo-1');
  });
});
