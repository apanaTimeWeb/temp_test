import { describe, expect, it } from 'vitest';
import { SUPERADMIN_PLANS_PROMOTIONS_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api';
import { SUPERADMIN_PLANS_PROMOTIONS_API } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/config/superadmin_plans_promotions.url_config';
import {
  PromotionsItemDtoSchema,
  PromotionsPaginationMetaSchema,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';

describe('superadmin_plans/plans_promotions live API contract', () => {
  it('exposes verified backend endpoints and enables network calls', () => {
    expect(SUPERADMIN_PLANS_PROMOTIONS_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_PLANS_PROMOTIONS_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_PLANS_PROMOTIONS_API.list).toBe('/api/v1/superadmin/plans/promotions');
    expect(SUPERADMIN_PLANS_PROMOTIONS_API.create).toBe('/api/v1/superadmin/plans/promotions');
    expect(SUPERADMIN_PLANS_PROMOTIONS_API.detail('promo-1')).toBe('/api/v1/superadmin/plans/promotions/promo-1');
  });

  it('validates backend promotion snapshot items and pagination metadata', () => {
    const percentPromo = PromotionsItemDtoSchema.parse({
      id: '11111111-1111-4111-8111-111111111111',
      code: 'DIWALI20',
      description: 'Festive campaign',
      active: true,
      discountKind: 'PERCENT',
      discountAmountMinor: null,
      currency: null,
      discountPercent: '20.0000',
      expiresAt: '2026-12-31T23:59:59.000Z',
      maxUses: null,
      revision: 0,
    });
    expect(percentPromo.usesCount).toBe(0);
    expect(percentPromo.maxUses).toBeNull();

    const fixedPromo = PromotionsItemDtoSchema.parse({
      id: '22222222-2222-4222-8222-222222222222',
      code: 'FLAT500',
      description: null,
      active: false,
      discountKind: 'FIXED',
      discountAmountMinor: '50000',
      currency: 'INR',
      discountPercent: null,
      expiresAt: null,
      maxUses: 50,
      revision: 1,
    });
    expect(fixedPromo.currency).toBe('INR');

    const meta = PromotionsPaginationMetaSchema.parse({
      total: 2,
      page: 1,
      limit: 12,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
    expect(meta.total).toBe(2);
  });
});
