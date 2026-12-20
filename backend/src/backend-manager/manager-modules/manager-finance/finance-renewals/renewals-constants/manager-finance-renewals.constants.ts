// RESPONSIBILITY: Constants, live PG payment modes, registered events, limits, and error/message keys for renewals.
// FLOW: controllers | services | repositories | exceptions -> manager-finance-renewals.constants.ts

export const MANAGER_RENEWALS_RATE_TIERS = Object.freeze({
  READ: 'MANAGER_FINANCE_READ',
  WRITE: 'MANAGER_FINANCE_WRITE',
});

// Live PG public.admin_payments_mode_enum.
export const MANAGER_RENEWALS_PAYMENT_MODES = ['CASH', 'UPI', 'CARD', 'BANK'] as const;
export type ManagerRenewalsPaymentMode = (typeof MANAGER_RENEWALS_PAYMENT_MODES)[number];

export const MANAGER_RENEWALS_MODE_ALIASES: Readonly<Record<string, ManagerRenewalsPaymentMode>> = Object.freeze({
  CASH: 'CASH',
  UPI: 'UPI',
  CARD: 'CARD',
  BANK: 'BANK',
  BANK_TRANSFER: 'BANK',
});

export const MANAGER_RENEWALS_FILTERS = ['all', 'expired', 'expiring_7', 'expiring_15'] as const;

export const MANAGER_RENEWALS_LIMITS = Object.freeze({
  LIST_LIMIT_MAX: 100,
  EXPORT_MAX_ROWS: 1000,
  DAYS_AHEAD_DEFAULT: 30,
  DAYS_AHEAD_MAX: 365,
  AUTO_RELEASE_GRACE_DAYS: 3,
  SEARCH_MAX: 100,
  REMARK_MAX: 255,
  NOTIF_TITLE_MAX: 160,
  MAX_AMOUNT_MINOR: 1000000000,
});

// Registered in src/core/event-registry.constants.ts (lines 122, 210, 223).
export const MANAGER_RENEWALS_EVENTS = Object.freeze({
  SUBSCRIPTION_RENEWED: 'SUBSCRIPTIONS.SUBSCRIPTION.RENEWED',
  PAYMENT_CREATED: 'FINANCE.PAYMENT.CREATED',
  NOTIFICATION_CREATED: 'COMMUNICATION.NOTIFICATION.CREATED',
});

export const MANAGER_RENEWALS_MESSAGES = Object.freeze({
  RENEWALS_LISTED: 'MANAGER.RENEWALS.LISTED',
  RENEWALS_EXPORTED: 'MANAGER.RENEWALS.EXPORTED',
  MEMBER_RENEWED: 'MANAGER.RENEWALS.MEMBER_RENEWED',
  REMINDER_SENT: 'MANAGER.RENEWALS.REMINDER_SENT',
  SEAT_RELEASED: 'MANAGER.RENEWALS.SEAT_RELEASED',
  SEATS_AUTO_RELEASED: 'MANAGER.RENEWALS.SEATS_AUTO_RELEASED',
});

export const MANAGER_RENEWALS_ERRORS = Object.freeze({
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.RENEWALS.VALIDATION_FAILED',
    messageKey: 'MANAGER.RENEWALS.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.RENEWALS.FORBIDDEN',
    messageKey: 'MANAGER.RENEWALS.FORBIDDEN',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER.RENEWALS.CONFLICT',
    messageKey: 'MANAGER.RENEWALS.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.RENEWALS.NOT_FOUND',
    messageKey: 'MANAGER.RENEWALS.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.RENEWALS.DATABASE_UNAVAILABLE',
    messageKey: 'MANAGER.RENEWALS.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.RENEWALS.TRANSACTION_FAILED',
    messageKey: 'MANAGER.RENEWALS.TRANSACTION_FAILED',
  },
});
