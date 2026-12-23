import { describe, expect, it } from 'vitest';
import { SUPERADMIN_PLANS_PRICING_CATALOG_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.api';
import { SUPERADMIN_PLANS_PRICING_CATALOG_API } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/config/superadmin_plans_pricing_catalog.url_config';
import {
  PricingCatalogPaginationMetaSchema,
  PricingCatalogPlanDtoSchema,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/schemas/SuperadminPlansPricingCatalogPlanSchema';

describe('superadmin_plans/plans_pricing_catalog live API contract', () => {
  it('exposes verified backend endpoints and enables network calls', () => {
    expect(SUPERADMIN_PLANS_PRICING_CATALOG_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_PLANS_PRICING_CATALOG_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_PLANS_PRICING_CATALOG_API.list).toBe('/api/v1/superadmin/plans/catalog');
    expect(SUPERADMIN_PLANS_PRICING_CATALOG_API.create).toBe('/api/v1/superadmin/plans/catalog');
    expect(SUPERADMIN_PLANS_PRICING_CATALOG_API.detail('plan-1')).toBe('/api/v1/superadmin/plans/catalog/plan-1');
  });

  it('validates backend pricing plan snapshot and pagination meta payloads', () => {
    const plan = PricingCatalogPlanDtoSchema.parse({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Starter Plan',
      currency: 'INR',
      monthlyMinor: '99900',
      halfYearlyMinor: '539400',
      yearlyMinor: '999000',
      branchLimit: 1,
      memberLimit: 250,
      adminLimit: 1,
      staffLimit: 3,
      seatLimit: null,
      lockerLimit: null,
      smsCredits: 500,
      whatsappCredits: 200,
      storageLimitBytes: '5368709120',
      apiAccess: false,
      exportAccess: true,
      advancedReports: false,
      freeTrial: true,
      trialDays: 14,
      backupPolicy: 'DAILY',
      supportLevel: 'STANDARD',
      tierType: 'STARTER',
      isPopular: false,
      active: true,
      revision: 0,
    });
    expect(plan.monthlyMinor).toBe('99900');

    const meta = PricingCatalogPaginationMetaSchema.parse({
      total: 1,
      page: 1,
      limit: 12,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
    expect(meta.total).toBe(1);
  });
});
