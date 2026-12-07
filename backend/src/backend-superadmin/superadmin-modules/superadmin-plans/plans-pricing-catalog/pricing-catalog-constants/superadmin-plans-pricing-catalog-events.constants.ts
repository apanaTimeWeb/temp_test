// RESPONSIBILITY: Local domain event names for plans-pricing-catalog (Rule 50).
// FLOW: Write/activation services -> superadmin-plans-pricing-catalog-events.constants.ts -> outbox event metadata.

/**
 * Canonical 3-segment `DOMAIN.ENTITY.ACTION` event constants for `plans-pricing-catalog`.
 * Intent: Keep sub-module autonomous offline while preserving host event-registry parity.
 * Edge Cases: Exactly 3 SCREAMING_SNAKE_CASE segments required by Rule 50.
 * Side Effects: None.
 * AI Notes: Aggregated into core `event-registry.constants.ts` at host wiring time.
 */
export const SUPERADMIN_PLANS_PRICING_CATALOG_EVENTS = Object.freeze({
  PLAN_CREATED: 'PLANS.PLAN.CREATED',
  PLAN_UPDATED: 'PLANS.PLAN.UPDATED',
  PLAN_ARCHIVED: 'PLANS.PLAN.ARCHIVED',
  PLAN_ACTIVATED: 'PLANS.PLAN.ACTIVATED',
} as const);

export type SuperadminPlansPricingCatalogEventName =
  (typeof SUPERADMIN_PLANS_PRICING_CATALOG_EVENTS)[keyof typeof SUPERADMIN_PLANS_PRICING_CATALOG_EVENTS];
