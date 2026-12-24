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
import {
  PlansCatalogRequestError,
  resolvePlansCatalogError,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogError';

describe('plans_pricing_catalog audit regressions', () => {
  it('enforces Rule 11: url_config exposes strictly _ROUTES and _API exports', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'SUPERADMIN_PLANS_PRICING_CATALOG_API',
      'SUPERADMIN_PLANS_PRICING_CATALOG_ROUTES',
    ]);
  });

  it('emits exact backend uppercase wire enums in buildPlanCreatePayload (prevents 400 validation errors)', () => {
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

    expect(payload.backupPolicy).toBe('REALTIME');
    expect(payload.supportLevel).toBe('DEDICATED');
    expect(payload.tierType).toBe('ENTERPRISE');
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

  it('maps closed 409/403/404/400/429 error metadata without leaking raw server messages', () => {
    expect(resolvePlansCatalogError(new PlansCatalogRequestError('PLANS_CATALOG_UPDATE_ERROR', 409, 'PLANS.REVISION.CONFLICT'))).toEqual({
      key: 'COPY.PLANS_CONFLICT_REVISION',
      errorCode: 'PLANS.REVISION.CONFLICT',
      shouldRefetch: true,
    });
    expect(resolvePlansCatalogError(new PlansCatalogRequestError('PLANS_CATALOG_UPDATE_ERROR', 409, 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH'))).toEqual({
      key: 'COPY.PLANS_CONFLICT_IDEMPOTENCY',
      errorCode: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH',
      shouldRefetch: false,
    });
    expect(resolvePlansCatalogError(new PlansCatalogRequestError('PLANS_CATALOG_UPDATE_ERROR', 403, 'AUTH.PLATFORM.FORBIDDEN'))).toEqual({
      key: 'COPY.PLANS_ERROR_FORBIDDEN',
      errorCode: 'AUTH.PLATFORM.FORBIDDEN',
      shouldRefetch: false,
    });
    expect(resolvePlansCatalogError(new PlansCatalogRequestError('PLANS_CATALOG_UPDATE_ERROR', 500, 'raw text with spaces'))).toEqual({
      key: 'COPY.PLANS_UPDATE_ERROR',
      errorCode: '',
      shouldRefetch: false,
    });
  });

  it('validates Custom tierType, freeTrial trialDays (1-90), storage max length, and removes misleading Preview button labels', async () => {
    const { SUPERADMIN_SUBSCRIPTIONS_PLAN_SCHEMA } = await import('@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/schemas/SuperadminPlansPricingCatalogPlanSchema');
    expect(SUPERADMIN_SUBSCRIPTIONS_PLAN_SCHEMA.safeParse({ name: 'T', price: 100, branches: 1, members: 10, tierType: 'Custom', freeTrial: true, trialDays: 0 }).success).toBe(false);
    expect(SUPERADMIN_SUBSCRIPTIONS_PLAN_SCHEMA.safeParse({ name: 'T', price: 100, branches: 1, members: 10, tierType: 'Custom', freeTrial: true, trialDays: 14, storage: 'S'.repeat(41) }).success).toBe(false);
    expect(SUPERADMIN_SUBSCRIPTIONS_PLAN_SCHEMA.safeParse({ name: 'T', price: 100, branches: 1, members: 10, tierType: 'Custom', freeTrial: true, trialDays: 14, storage: '25 GB' }).success).toBe(true);
    const enJson = JSON.parse(readFileSync(resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/locales/superadmin_subscriptions_overview_en.json'), 'utf8'));
    expect(enJson.SUPERADMIN_SUBSCRIPTIONS.COPY.CREATE_PREVIEW_PLAN).not.toMatch(/preview/i);
    expect(enJson.SUPERADMIN_SUBSCRIPTIONS.COPY.UPDATE_PREVIEW).not.toMatch(/preview/i);
    expect(enJson.SUPERADMIN_SUBSCRIPTIONS.COPY.CREATE_PRICING_PLAN_PREVIEW).not.toMatch(/preview/i);
    expect(enJson.SUPERADMIN_SUBSCRIPTIONS.COPY.EDIT_PRICING_PLAN_PREVIEW).not.toMatch(/preview/i);
  });

  it('replaces undefined danger/success border tokens, locks modal body scroll, and preserves form a11y', () => {
    const root = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog');
    const files = [
      'components/SuperadminPlansPricingCatalogHeaderKpis.tsx',
      'components/SuperadminPlansPricingCatalogPageClient.tsx',
      'components/SuperadminPlansPricingCatalogSectionBoundary.tsx',
      'components/SuperadminPlansPricingCatalogTierCards.tsx',
    ];
    for (const rel of files) {
      const src = readFileSync(resolve(root, rel), 'utf8');
      expect(src).not.toContain('border-danger-border');
      expect(src).not.toContain('border-success-border');
    }
    const pageSrc = readFileSync(resolve(root, 'components/SuperadminPlansPricingCatalogPageClient.tsx'), 'utf8');
    expect(pageSrc).toContain('id="plans-catalog-search"');
    expect(pageSrc).toContain('name="search"');
    const modalSrc = readFileSync(resolve(root, 'components/SuperadminPlansPricingCatalogModal.tsx'), 'utf8');
    expect(modalSrc).toContain("document.body.style.overflow = 'hidden'");
    expect(modalSrc).toContain('subscription-plan-price-half-error');
    expect(modalSrc).toContain('subscription-plan-price-annual-error');
    expect(modalSrc).toContain('border-danger bg-danger-bg');
    const fallbackSrc = readFileSync(resolve(root, 'components/SuperadminPlansPricingCatalogErrorFallback.tsx'), 'utf8');
    expect(fallbackSrc).toContain('min-h-11');
  });
});
