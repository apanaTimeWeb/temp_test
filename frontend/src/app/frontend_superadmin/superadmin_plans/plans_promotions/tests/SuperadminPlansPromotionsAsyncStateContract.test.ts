// RESPONSIBILITY: Define source-level test coverage for plans promotions using declared fixtures/contracts; it does not claim host runtime execution.
// FLOW: Test runner -> superadmin_plans/plans_promotions/tests/SuperadminPlansPromotionsAsyncStateContract.test.ts -> module-local test harness/fixtures -> assertions and regression evidence.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const MODULE_ROOT = resolve(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_plans/plans_promotions',
);
const COMPONENTS = resolve(MODULE_ROOT, 'components');

describe('plans_promotions async-state contract', () => {
  it('uses an accessible reduced-motion-safe loading skeleton', () => {
    const source = readFileSync(resolve(COMPONENTS, 'SuperadminPlansPromotionsListSkeleton.tsx'), 'utf8');
    expect(source).toContain('role="status"');
    expect(source).toContain('aria-busy="true"');
    expect(source).toContain('motion-reduce:animate-none');
    expect(source).toContain('key={key}');
  });
  it('wires the localized empty state for a zero-row promotions list', () => {
    const campaignList = readFileSync(resolve(COMPONENTS, 'SuperadminPlansPromotionsCampaignList.tsx'), 'utf8');
    const emptyState = readFileSync(resolve(COMPONENTS, 'SuperadminPlansPromotionsEmptyState.tsx'), 'utf8');
    expect(campaignList).toContain("import SuperadminPlansPromotionsEmptyState from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/components/SuperadminPlansPromotionsEmptyState'");
    expect(campaignList).toContain('promos.length === 0 ? (');
    expect(campaignList).toContain('<SuperadminPlansPromotionsEmptyState />');
    expect(emptyState).toContain("useTranslations('SUPERADMIN_BILLING')");
    expect(emptyState).toContain("COPY.TABLE_EMPTY");
    expect(emptyState).toContain('data-testid="superadmin-plans-promotions-empty-state"');
  });

  it('provides safe localized error recovery and wires route boundaries', () => {
    const fallback = readFileSync(resolve(COMPONENTS, 'SuperadminPlansPromotionsErrorFallback.tsx'), 'utf8');
    const loading = readFileSync(resolve(MODULE_ROOT, 'loading.tsx'), 'utf8');
    const error = readFileSync(resolve(MODULE_ROOT, 'error.tsx'), 'utf8');
    expect(fallback).toContain('role="alert"');
    expect(fallback).toContain('COPY.MODULE_ROUTE_ERROR_MESSAGE');
    expect(fallback).not.toContain('error.stack');
    expect(loading).toContain('SuperadminPlansPromotionsListSkeleton');
    expect(error).toContain('SuperadminPlansPromotionsErrorFallback');
    expect(error).not.toContain('...props');
  });
});
