// RESPONSIBILITY: Regression tests covering Rule 11 exports, exact 4-decimal percent wire format, plan targeting, safe delete, scoped keys, and >=300ms debounce.
// FLOW: Test runner -> SuperadminPlansPromotionsAuditRegressions.test.ts -> module units.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/config/superadmin_plans_promotions.url_config';
import { SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.query_keys';
import { PLANS_PROMOTIONS_SEARCH_DEBOUNCE_MS } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsDebounce';
import { unwrapPromotionsArray, unwrapPromotionsObject } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsEnvelope';
import { buildPromoCreatePayload, buildPromoTogglePayload, mapPromoDtoToFormValues, mapPromoDtoToView } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsMappers';

const PLAN_ID = '11111111-1111-4111-8111-111111111111';

describe('plans_promotions audit regressions', () => {
  it('enforces Rule 11: url_config exposes strictly _ROUTES and _API exports', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'SUPERADMIN_PLANS_PROMOTIONS_API',
      'SUPERADMIN_PLANS_PROMOTIONS_ROUTES',
    ]);
  });

  it('sends exact 4-decimal string discountPercent matching wired backend transport and preserves decimals & planIds', () => {
    const percentPayload = buildPromoCreatePayload({
      code: 'diwali20',
      discountKind: 'PERCENT',
      discountValue: '12.5',
      description: 'Festive discount',
      expiry: '2027-12-31',
      maxUses: 250,
      applicablePlanIds: [PLAN_ID],
    });
    expect(percentPayload.code).toBe('DIWALI20');
    expect(percentPayload.discountKind).toBe('PERCENT');
    expect(percentPayload.discountPercent).toBe('12.5000');
    expect(typeof percentPayload.discountPercent).toBe('string');
    expect(percentPayload.discountAmountMinor).toBeNull();
    expect(percentPayload.currency).toBeNull();
    expect(percentPayload.description).toBe('Festive discount');
    expect(percentPayload.applicablePlanIds).toEqual([PLAN_ID]);
    expect(percentPayload.maxUses).toBe(250);

    const toggled = buildPromoTogglePayload(
      {
        id: 'promo-1',
        code: 'SAVE10',
        description: null,
        active: true,
        discountKind: 'PERCENT',
        discountAmountMinor: null,
        currency: null,
        discountPercent: '10.0000',
        expiresAt: '2027-12-31T23:59:59.000Z',
        maxUses: null,
        applicablePlanIds: null,
        revision: 1,
      },
      false,
    );
    expect(toggled.active).toBe(false);
    expect(toggled.discountPercent).toBe('10.0000');
    expect(toggled.applicablePlanIds).toBeNull();
    expect(typeof toggled.maxUses).toBe('number');
  });

  it('distinguishes Inactive vs Expired vs Active and round-trips flat decimal amounts', () => {
    const inactive = mapPromoDtoToView({
      id: 'p1', code: 'PAUSED1', description: null, active: false, discountKind: 'FIXED',
      discountAmountMinor: '99950', currency: 'INR', discountPercent: null,
      expiresAt: '2099-01-01T00:00:00.000Z', maxUses: 10, usesCount: 10, revision: 0,
    }, 'en-IN');
    expect(inactive.status).toBe('Inactive');
    expect(inactive.isExhausted).toBe(true);

    const expired = mapPromoDtoToView({
      id: 'p2', code: 'OLD1', description: null, active: true, discountKind: 'PERCENT',
      discountAmountMinor: null, currency: null, discountPercent: '15.2500',
      expiresAt: '2020-01-01T00:00:00.000Z', maxUses: 10, usesCount: 0, revision: 0,
    }, 'en-IN');
    expect(expired.status).toBe('Expired');

    const form = mapPromoDtoToFormValues({
      id: 'p1', code: 'PAUSED1', description: 'Hi', active: false, discountKind: 'FIXED',
      discountAmountMinor: '99950', currency: 'INR', discountPercent: null,
      expiresAt: null, maxUses: 10, usesCount: 0, revision: 0,
    });
    expect(form.discountValue).toBe('999.5');
    expect(form.expiry).toBe('');
  });

  it('unwraps envelopes locally, scopes query keys, and enforces >=300ms debounce', () => {
    expect(unwrapPromotionsArray({ success: true, data: [{ id: '1' }] })).toEqual([{ id: '1' }]);
    expect(unwrapPromotionsObject({ success: true, data: { id: '1' } })).toEqual({ id: '1' });
    expect(
      SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.scopedList({ tenantId: 't-1', branchId: 'b-2', userId: 'u-3' }, { page: 1 }),
    ).toEqual(['superadmin', 'superadmin_plans', 'plans_promotions', 't-1', 'b-2', 'u-3', 'list', { page: 1 }]);
    expect(PLANS_PROMOTIONS_SEARCH_DEBOUNCE_MS).toBeGreaterThanOrEqual(300);
  });

  it('encodes dynamic id params, prevents raw error leaks, and uses semantic tokens + min-h-11', () => {
    const rawId = 'promo/a b?x=1';
    expect(urlConfig.SUPERADMIN_PLANS_PROMOTIONS_API.detail(rawId)).toBe(`/api/v1/superadmin/plans/promotions/${encodeURIComponent(rawId)}`);
    expect(urlConfig.SUPERADMIN_PLANS_PROMOTIONS_API.update(rawId)).toBe(`/api/v1/superadmin/plans/promotions/${encodeURIComponent(rawId)}`);
    expect(urlConfig.SUPERADMIN_PLANS_PROMOTIONS_API.remove(rawId)).toBe(`/api/v1/superadmin/plans/promotions/${encodeURIComponent(rawId)}`);
    expect(urlConfig.SUPERADMIN_PLANS_PROMOTIONS_API.planOptions).toBe('/api/v1/superadmin/plans/promotions/plan-options');

    const root = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_plans/plans_promotions');
    const hookSrc = readFileSync(resolve(root, 'hooks/useSuperadminPlansPromotions.ts'), 'utf8');
    const formSrc = readFileSync(resolve(root, 'hooks/useSuperadminPlansPromotionsForm.ts'), 'utf8');
    const pageSrc = readFileSync(resolve(root, 'components/SuperadminPlansPromotionsPageClient.tsx'), 'utf8');
    const fallbackSrc = readFileSync(resolve(root, 'components/SuperadminPlansPromotionsErrorFallback.tsx'), 'utf8');
    const confirmSrc = readFileSync(resolve(root, 'hooks/useSuperadminPlansPromotionsConfirm.ts'), 'utf8');
    const notFoundSrc = readFileSync(resolve(root, 'not-found.tsx'), 'utf8');

    expect(hookSrc).not.toContain('res.message');
    expect(hookSrc).not.toContain('error.message');
    expect(formSrc).not.toContain('err.message.trim()');
    expect(pageSrc).not.toContain('{vm.errorMessage}');
    for (const src of [fallbackSrc, confirmSrc, notFoundSrc]) {
      expect(src).not.toMatch(/(?<![-\w])text-secondary(?![-\w])/);
    }
    expect(notFoundSrc).toContain('min-h-11');
  });

  it('replaces undefined danger/success/warning border tokens, locks modal body scroll, and adds search id/name', () => {
    const root = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_plans/plans_promotions');
    const files = [
      'components/SuperadminPlansPromotionsCampaignCard.tsx',
      'components/SuperadminPlansPromotionsCampaignList.tsx',
      'components/SuperadminPlansPromotionsKpiGrid.tsx',
      'components/SuperadminPlansPromotionsPageClient.tsx',
      'components/SuperadminPlansPromotionsSectionBoundary.tsx',
    ];
    for (const rel of files) {
      const src = readFileSync(resolve(root, rel), 'utf8');
      expect(src).not.toContain('border-danger-border');
      expect(src).not.toContain('border-success-border');
      expect(src).not.toContain('border-warning-border');
    }
    const pageSrc = readFileSync(resolve(root, 'components/SuperadminPlansPromotionsPageClient.tsx'), 'utf8');
    expect(pageSrc).toContain("document.body.style.overflow = 'hidden'");
    const listSrc = readFileSync(resolve(root, 'components/SuperadminPlansPromotionsCampaignList.tsx'), 'utf8');
    expect(listSrc).toContain('id="plans-promotions-search"');
    expect(listSrc).toContain('name="search"');
    const fallbackSrc = readFileSync(resolve(root, 'components/SuperadminPlansPromotionsErrorFallback.tsx'), 'utf8');
    expect(fallbackSrc).toContain('min-h-11');
  });
});
