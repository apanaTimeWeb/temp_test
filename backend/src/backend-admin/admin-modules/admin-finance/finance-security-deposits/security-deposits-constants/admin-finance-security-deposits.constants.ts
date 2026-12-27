// RESPONSIBILITY: Constants, allowlists, events, messages, and error codes for security deposits.
// FLOW: controllers | services | exceptions | dto | mappers -> admin-finance-security-deposits.constants.ts

export const ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_FINANCE_SECURITY_DEPOSITS_DEFAULT_CURRENCY = 'INR' as const;

export const ADMIN_FINANCE_SECURITY_DEPOSITS_EVENT_SCHEMA_VERSION = 1 as const;

export const ADMIN_FINANCE_DEPOSIT_STATUSES = ['HELD', 'REFUNDED', 'FORFEITED'] as const;
export const ADMIN_FINANCE_DEPOSIT_FINAL_STATUSES = ['REFUNDED', 'FORFEITED'] as const;
export const ADMIN_FINANCE_DEPOSIT_FORMATS = ['json', 'rag'] as const;
export const ADMIN_FINANCE_DEPOSIT_REFUND_MODES = ['CASH', 'UPI', 'BANK', 'BANK_TRANSFER'] as const;
export const ADMIN_FINANCE_DEPOSIT_COLLECT_MODES = ['CASH', 'UPI', 'CARD', 'BANK', 'BANK_TRANSFER'] as const;

export const ADMIN_FINANCE_DEPOSIT_COLLECT_MODE_ALIASES: Record<string, 'CASH' | 'UPI' | 'CARD' | 'BANK'> = {
  CASH: 'CASH',
  UPI: 'UPI',
  CARD: 'CARD',
  BANK: 'BANK',
  BANK_TRANSFER: 'BANK',
};

export const ADMIN_FINANCE_DEPOSIT_COLLECT_LEDGER_ACCOUNT: Record<string, string> = {
  CASH: 'CASH_RECEIPTS',
  UPI: 'UPI_CLEARING',
  CARD: 'CARD_SETTLEMENT',
  BANK: 'BANK_SETTLEMENT',
  BANK_TRANSFER: 'BANK_SETTLEMENT',
};

export const ADMIN_FINANCE_DEPOSIT_REFUND_LEDGER_ACCOUNT: Record<string, string> = {
  CASH: 'CASH_RECEIPTS',
  UPI: 'UPI_CLEARING',
  BANK: 'BANK_SETTLEMENT',
  BANK_TRANSFER: 'BANK_SETTLEMENT',
};

export const DEPOSIT_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEPOSIT_ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const DEPOSIT_ISO_CURRENCY_RE = /^[A-Z]{3}$/;

export const ADMIN_FINANCE_SECURITY_DEPOSITS_EVENTS = {
  CREATED: 'FINANCE.SECURITY_DEPOSIT.CREATED',
  SETTLED: 'FINANCE.SECURITY_DEPOSIT.SETTLED',
} as const;

export const ADMIN_FINANCE_SECURITY_DEPOSITS_MESSAGES = {
  LISTED: 'ADMIN.FINANCE_DEPOSITS_LISTED',
  CREATED: 'ADMIN.FINANCE_DEPOSIT_CREATED',
  SETTLED: 'ADMIN.FINANCE_DEPOSIT_SETTLED',
} as const;

export const ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    messageKey: 'errors.admin_finance_deposits.validationFailed',
  },
  UNAUTHORIZED: {
    error: 'UNAUTHORIZED',
    errorCode: 'ADMIN.FINANCE_DEPOSITS.UNAUTHORIZED',
    messageKey: 'errors.admin_finance_deposits.unauthorized',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ADMIN.FINANCE_DEPOSITS.NOT_FOUND',
    messageKey: 'errors.admin_finance_deposits.notFound',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ADMIN.FINANCE_DEPOSITS.CONFLICT',
    messageKey: 'errors.admin_finance_deposits.conflict',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ADMIN.FINANCE_DEPOSITS.DATABASE_UNAVAILABLE',
    messageKey: 'errors.admin_finance_deposits.databaseUnavailable',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_ERROR',
    errorCode: 'ADMIN.FINANCE_DEPOSITS.TRANSACTION_FAILED',
    messageKey: 'errors.admin_finance_deposits.transactionFailed',
  },
} as const;
