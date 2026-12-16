// RESPONSIBILITY: Local domain event names for libraries-overview (Rule 50).
// FLOW: controllers/services -> superadmin-libraries-overview-events.constants.ts

/**
 * Canonical 3-segment `DOMAIN.ENTITY.ACTION` event constants for `libraries-overview`.
 * Intent: Keep sub-module autonomous offline while preserving host event-registry parity.
 * Edge Cases: Exactly 3 SCREAMING_SNAKE_CASE segments required by Rule 50.
 * Side Effects: None.
 * AI Notes: Aggregated into core `event-registry.constants.ts` at host wiring time.
 */
export const SUPERADMIN_LIBRARIES_OVERVIEW_EVENTS = Object.freeze({
  LIBRARY_CREATED: 'LIBRARIES.LIBRARY.CREATED',
  LIBRARY_UPDATED: 'LIBRARIES.LIBRARY.UPDATED',
  LIBRARY_DELETED: 'LIBRARIES.LIBRARY.DELETED',
  LIBRARY_STATUS_CHANGED: 'LIBRARIES.LIBRARY.STATUS_CHANGED',
  LIBRARY_ACCOUNT_CREATED: 'LIBRARIES.ACCOUNT.CREATED',
  LIBRARY_MODULES_UPDATED: 'LIBRARIES.MODULES.UPDATED',
} as const);
