// RESPONSIBILITY: Constants, live PG payment modes, registered event, limits, and error/message keys for fee collection.
// FLOW: controllers | services | repositories | exceptions -> manager-finance-collect-fee.constants.ts

export const MANAGER_COLLECT_FEE_RATE_TIERS = Object.freeze({
  READ: 'MANAGER_FINANCE_READ',
  WRITE: 'MANAGER_FINANCE_WRITE',
});

// Matches live PG public.admin_payments_mode_enum ('CASH', 'UPI', 'CARD', 'BANK').
export const MANAGER_COLLECT_FEE_PAYMENT_MODES = ['CASH', 'UPI', 'CARD', 'BANK'] as const;
export type ManagerCollectFeePaymentMode = (typeof MANAGER_COLLECT_FEE_PAYMENT_MODES)[number];

export const MANAGER_COLLECT_FEE_MODE_ALIASES: Readonly<Record<string, ManagerCollectFeePaymentMode>> = Object.freeze({
  CASH: 'CASH',
  UPI: 'UPI',
  CARD: 'CARD',
  BANK: 'BANK',
  BANK_TRANSFER: 'BANK',
});

export const MANAGER_COLLECT_FEE_LIMITS = Object.freeze({
  LOOKUP_LIMIT_MAX: 100,
  SEARCH_MAX: 100,
  COUPON_CODE_MAX: 40,
  TXN_ID_MAX: 120,
  RECEIVED_BY_MAX: 120,
  REMARK_MAX: 255,
  MAX_AMOUNT_MINOR: 1000000000,
});

export const MANAGER_COLLECT_FEE_EVENTS = Object.freeze({
  PAYMENT_CREATED: 'FINANCE.PAYMENT.CREATED',
});

export const MANAGER_COLLECT_FEE_MESSAGES = Object.freeze({
  STUDENTS_FOUND: 'MANAGER.COLLECT_FEE.STUDENTS_FOUND',
  STUDENT_PLAN_LOADED: 'MANAGER.COLLECT_FEE.STUDENT_PLAN_LOADED',
  PAYMENT_MODES: 'MANAGER.COLLECT_FEE.PAYMENT_MODES',
  COUPON_VALID: 'MANAGER.COLLECT_FEE.COUPON_VALID',
  FEE_COLLECTED: 'MANAGER.COLLECT_FEE.FEE_COLLECTED',
});

export const MANAGER_COLLECT_FEE_ERRORS = Object.freeze({
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.COLLECT_FEE.VALIDATION_FAILED',
    messageKey: 'MANAGER.COLLECT_FEE.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.COLLECT_FEE.FORBIDDEN',
    messageKey: 'MANAGER.COLLECT_FEE.FORBIDDEN',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.COLLECT_FEE.NOT_FOUND',
    messageKey: 'MANAGER.COLLECT_FEE.NOT_FOUND',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER.COLLECT_FEE.CONFLICT',
    messageKey: 'MANAGER.COLLECT_FEE.CONFLICT',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.COLLECT_FEE.DATABASE_UNAVAILABLE',
    messageKey: 'MANAGER.COLLECT_FEE.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.COLLECT_FEE.TRANSACTION_FAILED',
    messageKey: 'MANAGER.COLLECT_FEE.TRANSACTION_FAILED',
  },
});
