// RESPONSIBILITY: Constants, live PG enums, mode aliases, registered event, limits, and error/message keys for fines and payments.
// FLOW: controllers | services | repositories | exceptions -> manager-finance-fines-payments.constants.ts

export const MANAGER_FINES_PAYMENTS_RATE_TIERS = Object.freeze({
  READ: 'MANAGER_FINANCE_READ',
  WRITE: 'MANAGER_FINANCE_WRITE',
});

// Live PG public.manager_fines_fine_type_enum.
export const MANAGER_FINES_TYPES = ['LATE_FEE', 'LOST_KEY', 'DISCIPLINE', 'DAMAGE'] as const;
export type ManagerFineType = (typeof MANAGER_FINES_TYPES)[number];

// Live PG public.manager_fines_status_enum (aligned via migration 1796600000065).
export const MANAGER_FINES_STATUSES = ['PENDING', 'PARTIAL', 'PAID', 'WAIVED', 'OVERDUE'] as const;
export type ManagerFineLiveStatus = (typeof MANAGER_FINES_STATUSES)[number];

// Live PG public.admin_payments_mode_enum.
export const MANAGER_FINES_PAYMENT_MODES = ['CASH', 'UPI', 'CARD', 'BANK'] as const;
export type ManagerFinePaymentMode = (typeof MANAGER_FINES_PAYMENT_MODES)[number];

export const MANAGER_FINES_MODE_ALIASES: Readonly<Record<string, ManagerFinePaymentMode>> = Object.freeze({
  CASH: 'CASH',
  UPI: 'UPI',
  CARD: 'CARD',
  BANK: 'BANK',
  BANK_TRANSFER: 'BANK',
});

export const MANAGER_FINES_PAYMENTS_LIMITS = Object.freeze({
  LIST_LIMIT_MAX: 100,
  EXPORT_MAX_ROWS: 1000,
  SEARCH_MAX: 100,
  WAIVE_REASON_MAX: 255,
  TXN_ID_MAX: 120,
  RECEIVED_BY_MAX: 120,
  REMARK_MAX: 255,
  MAX_AMOUNT_MINOR: 1000000000,
});

// Registered in src/core/event-registry.constants.ts:223. No registered fine-waived event exists yet.
export const MANAGER_FINES_PAYMENTS_EVENTS = Object.freeze({
  PAYMENT_CREATED: 'FINANCE.PAYMENT.CREATED',
});

export const MANAGER_FINES_PAYMENTS_MESSAGES = Object.freeze({
  FINES_LISTED: 'MANAGER.FINES.LISTED',
  FINES_EXPORTED: 'MANAGER.FINES.EXPORTED',
  FINE_CREATED: 'MANAGER.FINES.CREATED',
  FINE_WAIVED: 'MANAGER.FINES.WAIVED',
  FINE_COLLECTED: 'MANAGER.FINES.COLLECTED',
});

export const MANAGER_FINES_PAYMENTS_ERRORS = Object.freeze({
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.FINES.VALIDATION_FAILED',
    messageKey: 'MANAGER.FINES.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.FINES.FORBIDDEN',
    messageKey: 'MANAGER.FINES.FORBIDDEN',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER.FINES.CONFLICT',
    messageKey: 'MANAGER.FINES.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.FINES.NOT_FOUND',
    messageKey: 'MANAGER.FINES.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.FINES.DATABASE_UNAVAILABLE',
    messageKey: 'MANAGER.FINES.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.FINES.TRANSACTION_FAILED',
    messageKey: 'MANAGER.FINES.TRANSACTION_FAILED',
  },
});
