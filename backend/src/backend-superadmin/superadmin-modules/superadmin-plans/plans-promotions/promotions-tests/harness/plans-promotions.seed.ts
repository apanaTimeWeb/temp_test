// RESPONSIBILITY: Deterministic idempotent seed dataset for plans-promotions (Rule 55 & Section 20).
// FLOW: Standalone harness -> plans-promotions.seed.ts -> fixed UUID promotion records.

import type { PromotionDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-types/superadmin-plans-promotions-types.js';

/**
 * Deterministic fixed-ID seed records for standalone `plans-promotions` testing.
 * Intent: Reproducible test baseline without random UUIDs or live database side effects.
 * Edge Cases: Covers both `PERCENTAGE` (`Active`) and `FIXED_MINOR` (`Expired`) campaigns.
 * Side Effects: None.
 * AI Notes: Compliant with Rule 55 deterministic seeds.
 */
export const PLANS_PROMOTIONS_DETERMINISTIC_SEEDS: readonly PromotionDomainRecord[] = Object.freeze([
  {
    id: '22222222-2222-4222-8222-222222222201',
    code: 'LAUNCH20',
    description: 'Launch 20% off',
    active: true,
    discountKind: 'PERCENT',
    discountAmountMinor: null,
    currency: null,
    discountPercent: 20,
    expiresAt: '2027-12-31T23:59:59.000Z',
    maxUses: 100,
    usesCount: 12,
    status: 'Active',
    revision: 0,
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    code: 'FLAT999',
    description: 'Flat INR 999 off',
    active: false,
    discountKind: 'FIXED',
    discountAmountMinor: '99900',
    currency: 'INR',
    discountPercent: null,
    expiresAt: '2025-12-31T23:59:59.000Z',
    maxUses: 50,
    usesCount: 50,
    status: 'Expired',
    revision: 1,
  },
]);
