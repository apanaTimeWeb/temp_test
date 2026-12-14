import { describe, expect, it } from 'vitest';
import { SUPERADMIN_PLANS_PRICING_CATALOG_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.api';
import { SUPERADMIN_PLANS_PRICING_CATALOG_API } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/config/superadmin_plans_pricing_catalog.url_config';

describe('superadmin_plans/plans_pricing_catalog live API contract', () => {
  it('exposes verified backend endpoints and enables network calls', () => {
    expect(SUPERADMIN_PLANS_PRICING_CATALOG_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_PLANS_PRICING_CATALOG_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_PLANS_PRICING_CATALOG_API.list).toBe('/api/v1/superadmin/plans/catalog');
    expect(SUPERADMIN_PLANS_PRICING_CATALOG_API.create).toBe('/api/v1/superadmin/plans/catalog');
    expect(SUPERADMIN_PLANS_PRICING_CATALOG_API.detail('plan-1')).toBe('/api/v1/superadmin/plans/catalog/plan-1');
  });
});
