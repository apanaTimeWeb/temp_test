// RESPONSIBILITY: Pure read-model projection helpers for plans-promotions (Rule 82A & Rule 89).
// FLOW: Read/Query services -> superadmin-plans-promotions-read-model.domain.ts -> campaign KPI aggregates.

import type { PromotionDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-types/superadmin-plans-promotions-types.js';

/**
 * KPI summary derived strictly from persisted promotion campaigns (matching frontend 4 KPI cards).
 */
export interface PromotionsSummaryMetrics {
  readonly activeCount: number;
  readonly expiredCount: number;
  readonly totalUses: number;
  readonly totalMaxUses: number;
}

/**
 * Pure read-model projection helper for promotion campaign KPIs.
 * Intent: Compute `activeCount`, `expiredCount`, `totalUses`, and `totalMaxUses` deterministically.
 * Edge Cases: Handles empty promotion list returning zero totals.
 * Side Effects: None.
 * AI Notes: Mirrors `SuperadminPlansPromotionsKpiGrid` aggregate requirements.
 */
export function buildPromotionsSummaryMetrics(
  promotions: readonly PromotionDomainRecord[],
): PromotionsSummaryMetrics {
  let activeCount = 0;
  let expiredCount = 0;
  let totalUses = 0;
  let totalMaxUses = 0;
  for (const promo of promotions) {
    if (promo.status === 'Active') activeCount++;
    else expiredCount++;
    totalUses += promo.usesCount;
    totalMaxUses += promo.maxUses;
  }
  return Object.freeze({
    activeCount,
    expiredCount,
    totalUses,
    totalMaxUses,
  });
}
