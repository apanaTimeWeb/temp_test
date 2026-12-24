// RESPONSIBILITY: Unit tests for plans_promotions clean typed schema (% / Flat INR, decimal precision, optional expiry, plan targeting).
// FLOW: Test runner -> SuperadminPlansPromotionsPromoSchema.test.ts -> Zod assertions.
import { describe, expect, it } from 'vitest';
import { SuperadminBillingPromoSchema } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';

const baseValues = {
  code: 'diwali50',
  discountKind: 'PERCENT' as const,
  discountValue: '20',
  description: 'Festive launch offer',
  expiry: '2027-12-31',
  maxUses: 100,
  applicablePlanIds: [],
};

describe('plans promotions promo schema', () => {
  it('normalizes codes to uppercase and allows optional empty expiry', () => {
    const parsed = SuperadminBillingPromoSchema.parse({ ...baseValues, expiry: '' });
    expect(parsed.code).toBe('DIWALI50');
    expect(parsed.expiry).toBe('');
  });

  it.each(['20', '12.5', '0.5', '100'])('accepts valid percentage value %s', (discountValue) => {
    expect(SuperadminBillingPromoSchema.safeParse({ ...baseValues, discountKind: 'PERCENT', discountValue }).success).toBe(true);
  });

  it.each(['500', '999.50', '1', '10000000'])('accepts valid flat INR value %s', (discountValue) => {
    expect(SuperadminBillingPromoSchema.safeParse({ ...baseValues, discountKind: 'FIXED', discountValue }).success).toBe(true);
  });

  it.each([
    ['PERCENT', '0'],
    ['PERCENT', '100.01'],
    ['PERCENT', '12.345'],
    ['PERCENT', '20%'],
    ['FIXED', '0'],
    ['FIXED', '-100'],
    ['FIXED', 'abc'],
    ['FIXED', '10000000.01'],
  ])('rejects invalid %s value %s', (discountKind, discountValue) => {
    expect(
      SuperadminBillingPromoSchema.safeParse({ ...baseValues, discountKind: discountKind as 'PERCENT' | 'FIXED', discountValue }).success,
    ).toBe(false);
  });
});
