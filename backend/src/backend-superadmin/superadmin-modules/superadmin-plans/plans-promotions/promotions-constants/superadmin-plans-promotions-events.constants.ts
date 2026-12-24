// RESPONSIBILITY: Local domain event names for plans-promotions (Rule 50).
// FLOW: controllers/services -> superadmin-plans-promotions-events.constants.ts

/**
 * Canonical 3-segment `DOMAIN.ENTITY.ACTION` event constants for `plans-promotions`.
 * Intent: Keep sub-module autonomous offline while preserving host event-registry parity.
 * Edge Cases: Exactly 3 SCREAMING_SNAKE_CASE segments required by Rule 50.
 * Side Effects: None.
 * AI Notes: Aggregated into core `event-registry.constants.ts` at host wiring time.
 */
export const SUPERADMIN_PLANS_PROMOTIONS_EVENTS = Object.freeze({
  PROMOTION_CREATED: 'PLANS.PROMOTION.CREATED',
  PROMOTION_UPDATED: 'PLANS.PROMOTION.UPDATED',
  PROMOTION_DELETED: 'PLANS.PROMOTION.DELETED',
  // Reserved future lifecycle events (not currently emitted or registered in core event-registry.constants.ts).
  PROMOTION_REDEEMED: 'PLANS.PROMOTION.REDEEMED',
  PROMOTION_EXPIRED: 'PLANS.PROMOTION.EXPIRED',
} as const);

export type SuperadminPlansPromotionsEventName =
  (typeof SUPERADMIN_PLANS_PROMOTIONS_EVENTS)[keyof typeof SUPERADMIN_PLANS_PROMOTIONS_EVENTS];
