// RESPONSIBILITY: Constants and error codes for manager member trust scores.
// FLOW: ManagerFinanceTrustScoresQueryController | ManagerFinanceTrustScoresValidationException -> manager-finance-trust-scores.constants.ts

export const MANAGER_TRUST_SCORES_RATE_TIER = 'MANAGER_FINANCE_READ' as const;

export const MANAGER_TRUST_SCORES_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_TRUST_SCORES_VALIDATION_FAILED',
    messageKey: 'MANAGER.TRUST_SCORES.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_TRUST_SCORES_NOT_FOUND',
    messageKey: 'MANAGER.TRUST_SCORES.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_TRUST_SCORES_DB_UNAVAILABLE',
    messageKey: 'MANAGER.TRUST_SCORES.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_TRUST_SCORES_TX_FAILED',
    messageKey: 'MANAGER.TRUST_SCORES.TRANSACTION_FAILED',
  },
} as const;
