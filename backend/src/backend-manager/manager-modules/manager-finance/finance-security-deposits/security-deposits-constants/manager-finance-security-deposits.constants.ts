// RESPONSIBILITY: Constants, live PG enums, registered events, limits, and error/message keys for security deposits.
// FLOW: controllers | services | repositories | exceptions -> manager-finance-security-deposits.constants.ts

export const MANAGER_SECURITY_DEPOSITS_RATE_TIERS = Object.freeze({
  READ: 'MANAGER_FINANCE_READ',
  WRITE: 'MANAGER_FINANCE_WRITE',
});

// Matches live PG public.admin_security_deposits_status_enum ('PARTIAL_DEDUCTED' does not exist).
export const MANAGER_DEPOSIT_STATUSES = ['HELD', 'REFUNDED', 'FORFEITED'] as const;
export type ManagerDepositLiveStatus = (typeof MANAGER_DEPOSIT_STATUSES)[number];

export const MANAGER_DEPOSIT_REFUND_MODES = ['CASH', 'UPI', 'CARD', 'BANK'] as const;
export type ManagerDepositRefundMode = (typeof MANAGER_DEPOSIT_REFUND_MODES)[number];

export const MANAGER_DEPOSIT_MODE_ALIASES: Readonly<Record<string, ManagerDepositRefundMode>> = Object.freeze({
  CASH: 'CASH',
  UPI: 'UPI',
  CARD: 'CARD',
  BANK: 'BANK',
  BANK_TRANSFER: 'BANK',
});

export const MANAGER_SECURITY_DEPOSITS_LIMITS = Object.freeze({
  LIST_LIMIT_MAX: 100,
  EXPORT_MAX_ROWS: 1000,
  SEARCH_MAX: 100,
  REASON_MAX: 255,
  MAX_AMOUNT_MINOR: 1000000000,
});

// Registered in src/core/event-registry.constants.ts (lines 227, 230).
export const MANAGER_SECURITY_DEPOSITS_EVENTS = Object.freeze({
  DEPOSIT_CREATED: 'FINANCE.SECURITY_DEPOSIT.CREATED',
  DEPOSIT_SETTLED: 'FINANCE.SECURITY_DEPOSIT.SETTLED',
  REFUND_CREATED: 'FINANCE.REFUND.CREATED',
});

export const MANAGER_SECURITY_DEPOSITS_MESSAGES = Object.freeze({
  DEPOSITS_LISTED: 'MANAGER.DEPOSITS.LISTED',
  DEPOSITS_EXPORTED: 'MANAGER.DEPOSITS.EXPORTED',
  DEPOSIT_CREATED: 'MANAGER.DEPOSITS.CREATED',
  DEPOSIT_DEDUCTED: 'MANAGER.DEPOSITS.DEDUCTED',
  DEPOSIT_REFUNDED: 'MANAGER.DEPOSITS.REFUNDED',
});

export const MANAGER_SECURITY_DEPOSITS_ERRORS = Object.freeze({
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.DEPOSITS.VALIDATION_FAILED',
    messageKey: 'MANAGER.DEPOSITS.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.DEPOSITS.FORBIDDEN',
    messageKey: 'MANAGER.DEPOSITS.FORBIDDEN',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER.DEPOSITS.CONFLICT',
    messageKey: 'MANAGER.DEPOSITS.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.DEPOSITS.NOT_FOUND',
    messageKey: 'MANAGER.DEPOSITS.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.DEPOSITS.DATABASE_UNAVAILABLE',
    messageKey: 'MANAGER.DEPOSITS.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.DEPOSITS.TRANSACTION_FAILED',
    messageKey: 'MANAGER.DEPOSITS.TRANSACTION_FAILED',
  },
});
