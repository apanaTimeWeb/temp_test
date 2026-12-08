// RESPONSIBILITY: Pure read-model projection helpers for plans-pricing-catalog (Rule 82A & Rule 89).
// FLOW: Read/Query services -> superadmin-plans-pricing-catalog-read-model.domain.ts -> KPI & summary calculations.

import type { PricingPlanDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-types/superadmin-plans-pricing-catalog-types.js';

/**
 * Header KPI summary derived strictly from persisted catalog plans (zero mock constants).
 */
export interface PricingCatalogSummaryMetrics {
  readonly totalPlans: number;
  readonly activePlans: number;
  readonly popularPlans: number;
  readonly trialEnabledPlans: number;
}

/**
 * Pure read-model projection helper for pricing catalog summary KPIs.
 * Intent: Compute accurate catalog aggregates without mutating input arrays.
 * Edge Cases: Handles empty catalog cleanly returning zero counts.
 * Side Effects: None.
 * AI Notes: Used by query services and response mappers.
 */
export function buildPricingCatalogSummaryMetrics(
  plans: readonly PricingPlanDomainRecord[],
): PricingCatalogSummaryMetrics {
  let activePlans = 0;
  let popularPlans = 0;
  let trialEnabledPlans = 0;
  for (const plan of plans) {
    if (plan.active) activePlans++;
    if (plan.isPopular) popularPlans++;
    if (plan.freeTrial === true) trialEnabledPlans++;
  }
  return Object.freeze({
    totalPlans: plans.length,
    activePlans,
    popularPlans,
    trialEnabledPlans,
  });
}
