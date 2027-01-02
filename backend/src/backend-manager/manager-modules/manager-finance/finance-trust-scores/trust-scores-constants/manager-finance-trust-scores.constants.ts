// RESPONSIBILITY: Constants, live PG badge enum, limits, and dotted Rule 64 keys for trust scores.
// FLOW: controller | service | repository | exceptions -> manager-finance-trust-scores.constants.ts

export const MANAGER_TRUST_SCORES_RATE_TIER = 'MANAGER_FINANCE_READ' as const;

// Matches live PG public.manager_member_trust_scores_badge_enum.
export const MANAGER_TRUST_BADGES = ['RELIABLE', 'MODERATE', 'LOW'] as const;
export type ManagerTrustBadgeValue = (typeof MANAGER_TRUST_BADGES)[number];

export const MANAGER_TRUST_SCORES_LIMITS = Object.freeze({
  LIST_LIMIT_MAX: 100,
  EXPORT_MAX_ROWS: 1000,
  SHIFT_MAX: 255,
  SEARCH_MAX: 100,
  SMART_ID_MAX: 64,
});

export const MANAGER_TRUST_SCORES_MESSAGES = Object.freeze({
  TRUST_SCORES_LISTED: 'MANAGER.TRUST_SCORES.LISTED',
  TRUST_SCORES_EXPORTED: 'MANAGER.TRUST_SCORES.EXPORTED',
  TRUST_SCORE_LOADED: 'MANAGER.TRUST_SCORES.LOADED',
});

export const MANAGER_TRUST_SCORES_ERRORS = Object.freeze({
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.TRUST_SCORES.VALIDATION_FAILED',
    messageKey: 'MANAGER.TRUST_SCORES.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.TRUST_SCORES.FORBIDDEN',
    messageKey: 'MANAGER.TRUST_SCORES.FORBIDDEN',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.TRUST_SCORES.NOT_FOUND',
    messageKey: 'MANAGER.TRUST_SCORES.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.TRUST_SCORES.DATABASE_UNAVAILABLE',
    messageKey: 'MANAGER.TRUST_SCORES.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.TRUST_SCORES.TRANSACTION_FAILED',
    messageKey: 'MANAGER.TRUST_SCORES.TRANSACTION_FAILED',
  },
});
