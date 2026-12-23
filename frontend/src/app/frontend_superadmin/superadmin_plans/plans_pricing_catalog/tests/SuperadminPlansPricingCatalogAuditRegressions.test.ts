// RESPONSIBILITY: Regression tests covering Rule 11 exports, exact backend title-case enum parity, Envelope unwrap, scoped query keys, and 300ms debounce.
// FLOW: Test runner -> SuperadminPlansPricingCatalogAuditRegressions.test.ts -> module units.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/config/superadmin_plans_pricing_catalog.url_config';
import { SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.query_keys';
import { PLANS_PRICING_CATALOG_SEARCH_DEBOUNCE_MS } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalogDebounce';
import {
  unwrapPlansCatalogArray,
  unwrapPlansCatalogObject,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogEnvelope';
import {
  buildPlanCreatePayload,
  mapDtoToPlan,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogMappers';

describe('plans_pricing_catalog audit regressions', () => {
  it('enforces Rule 11: url_config exposes strictly _ROUTES and _API exports', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'SUPERADMIN_PLANS_PRICING_CATALOG_API',
      'SUPERADMIN_PLANS_PRICING_CATALOG_ROUTES',
    ]);
  });

  it('emits exact backend title-case enums in buildPlanCreatePayload (prevents 400 validation errors)', () => {
    const payload = buildPlanCreatePayload(
      {
        name: 'Enterprise Cloud',
        price: 4999,
        priceHalfYearly: 26994,
        priceAnnual: 49990,
        branches: 10,
        members: 5000,
        storage: '100 GB',
        adminUsers: 20,
        staffUsers: 50,
        smsCredits: 10000,
        whatsappCredits: 5000,
        apiAccess: true,
        exportAccess: true,
        advancedReports: true,
        freeTrial: true,
        trialDays: 14,
        backupPolicy: 'Realtime',
        supportLevel: 'Dedicated 24/7',
        tierType: 'Enterprise',
        isPopular: true,
        active: true,
      },
      false,
    );

    expect(payload.backupPolicy).toBe('Realtime');
    expect(payload.supportLevel).toBe('Dedicated 24/7');
    expect(payload.tierType).toBe('Enterprise');
    expect(payload.monthlyMinor).toBe('499900');
    expect(payload.storageLimitBytes).toBe(String(100 * 1024 * 1024 * 1024));
  });

  it('preserves nullable fields without fake defaults in mapDtoToPlan', () => {
    const mapped = mapDtoToPlan({
      id: 'p-1',
      name: 'Minimal Plan',
      currency: 'INR',
      monthlyMinor: '10000',
      halfYearlyMinor: null,
      yearlyMinor: null,
      branchLimit: 1,
      memberLimit: 50,
      adminLimit: null,
      staffLimit: null,
      seatLimit: null,
      lockerLimit: null,
      smsCredits: null,
      whatsappCredits: null,
      storageLimitBytes: null,
      apiAccess: null,
      exportAccess: null,
      advancedReports: null,
      freeTrial: null,
      trialDays: null,
      backupPolicy: null,
      supportLevel: null,
      tierType: null,
      isPopular: false,
      active: true,
      revision: 2,
    });

    expect(mapped.storage).toBeUndefined();
    expect(mapped.adminUsers).toBeUndefined();
    expect(mapped.staffUsers).toBeUndefined();
    expect(mapped.smsCredits).toBeUndefined();
    expect(mapped.whatsappCredits).toBeUndefined();
    expect(mapped.trialDays).toBeUndefined();
    expect(mapped.revision).toBe(2);
  });

  it('unwraps envelopes locally, scopes query keys, and enforces >=300ms debounce', () => {
    expect(unwrapPlansCatalogArray({ success: true, data: [{ id: '1' }] })).toEqual([{ id: '1' }]);
    expect(unwrapPlansCatalogObject({ success: true, data: { id: '1' } })).toEqual({ id: '1' });
    expect(
      SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.scopedList(
        { tenantId: 't-1', branchId: 'b-2', userId: 'u-3' },
        { page: 1 },
      ),
    ).toEqual(['superadmin', 'superadmin_plans', 'plans_pricing_catalog', 't-1', 'b-2', 'u-3', 'list', { page: 1 }]);
    expect(PLANS_PRICING_CATALOG_SEARCH_DEBOUNCE_MS).toBeGreaterThanOrEqual(300);
  });

  it('encodes dynamic id params, prevents raw error leaks, and uses semantic tokens + min-h-11', () => {
    const rawId = 'plan/a b?x=1';
    expect(urlConfig.SUPERADMIN_PLANS_PRICING_CATALOG_API.detail(rawId)).toBe(
      `/api/v1/superadmin/plans/catalog/${encodeURIComponent(rawId)}`,
    );
    expect(urlConfig.SUPERADMIN_PLANS_PRICING_CATALOG_API.update(rawId)).toBe(
      `/api/v1/superadmin/plans/catalog/${encodeURIComponent(rawId)}`,
    );

    const root = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog');
    const hookSrc = readFileSync(resolve(root, 'hooks/useSuperadminPlansPricingCatalog.ts'), 'utf8');
    const pageSrc = readFileSync(resolve(root, 'components/SuperadminPlansPricingCatalogPageClient.tsx'), 'utf8');
    const fallbackSrc = readFileSync(resolve(root, 'components/SuperadminPlansPricingCatalogErrorFallback.tsx'), 'utf8');
    const confirmSrc = readFileSync(resolve(root, 'hooks/useSuperadminPlansPricingCatalogConfirm.ts'), 'utf8');
    const notFoundSrc = readFileSync(resolve(root, 'not-found.tsx'), 'utf8');

    expect(hookSrc).not.toContain('res.message');
    expect(hookSrc).not.toContain('error.message');
    expect(pageSrc).not.toContain('showToast(err instanceof Error');
    expect(pageSrc).not.toContain('{errorMessage}');

    for (const src of [fallbackSrc, confirmSrc, notFoundSrc]) {
      expect(src).not.toMatch(/(?<![-\w])text-secondary(?![-\w])/);
    }
    expect(notFoundSrc).toContain('min-h-11');
  });
});
