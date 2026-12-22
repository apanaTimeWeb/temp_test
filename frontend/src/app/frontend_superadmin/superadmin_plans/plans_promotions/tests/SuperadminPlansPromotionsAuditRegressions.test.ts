// RESPONSIBILITY: Regression tests covering Rule 11 exports, backend integer discountPercent & non-null maxUses parity, Envelope unwrap, scoped query keys, and 300ms debounce.
// FLOW: Test runner -> SuperadminPlansPromotionsAuditRegressions.test.ts -> module units.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as urlConfig from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/config/superadmin_plans_promotions.url_config';
import { SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.query_keys';
import { PLANS_PROMOTIONS_SEARCH_DEBOUNCE_MS } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/hooks/useSuperadminPlansPromotionsDebounce';
import {
  unwrapPromotionsArray,
  unwrapPromotionsObject,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsEnvelope';
import {
  buildPromoCreatePayload,
  buildPromoTogglePayload,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsMappers';

describe('plans_promotions audit regressions', () => {
  it('enforces Rule 11: url_config exposes strictly _ROUTES and _API exports', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'SUPERADMIN_PLANS_PROMOTIONS_API',
      'SUPERADMIN_PLANS_PROMOTIONS_ROUTES',
    ]);
  });

  it('sends integer number discountPercent and non-null maxUses matching backend Zod contract', () => {
    const percentPayload = buildPromoCreatePayload({
      code: 'diwali20',
      discount: '20.4%',
      expiry: '2027-12-31',
      maxUses: 250,
    });
    expect(percentPayload.code).toBe('DIWALI20');
    expect(percentPayload.discountKind).toBe('PERCENT');
    expect(percentPayload.discountPercent).toBe(20);
    expect(typeof percentPayload.discountPercent).toBe('number');
    expect(percentPayload.discountAmountMinor).toBeNull();
    expect(percentPayload.currency).toBeNull();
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
        revision: 1,
      },
      false,
    );
    expect(toggled.active).toBe(false);
    expect(toggled.discountPercent).toBe(10);
    expect(typeof toggled.maxUses).toBe('number');
    expect(toggled.maxUses).toBeGreaterThanOrEqual(1);
  });

  it('unwraps envelopes locally, scopes query keys, and enforces >=300ms debounce', () => {
    expect(unwrapPromotionsArray({ success: true, data: [{ id: '1' }] })).toEqual([{ id: '1' }]);
    expect(unwrapPromotionsObject({ success: true, data: { id: '1' } })).toEqual({ id: '1' });
    expect(
      SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.scopedList(
        { tenantId: 't-1', branchId: 'b-2', userId: 'u-3' },
        { page: 1 },
      ),
    ).toEqual(['superadmin', 'superadmin_plans', 'plans_promotions', 't-1', 'b-2', 'u-3', 'list', { page: 1 }]);
    expect(PLANS_PROMOTIONS_SEARCH_DEBOUNCE_MS).toBeGreaterThanOrEqual(300);
  });

  it('encodes dynamic id params, prevents raw error leaks, and uses semantic tokens + min-h-11', () => {
    const rawId = 'promo/a b?x=1';
    expect(urlConfig.SUPERADMIN_PLANS_PROMOTIONS_API.detail(rawId)).toBe(
      `/api/v1/superadmin/plans/promotions/${encodeURIComponent(rawId)}`,
    );
    expect(urlConfig.SUPERADMIN_PLANS_PROMOTIONS_API.update(rawId)).toBe(
      `/api/v1/superadmin/plans/promotions/${encodeURIComponent(rawId)}`,
    );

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
});
