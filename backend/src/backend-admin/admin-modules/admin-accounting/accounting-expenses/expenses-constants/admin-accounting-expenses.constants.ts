// RESPONSIBILITY: Constants, enums, thresholds, and structured error codes for accounting expenses (Rule 5, Rule 64, Rule 95).
// FLOW: controllers | services | exceptions -> admin-accounting-expenses.constants.ts

export const ADMIN_ACCOUNTING_EXPENSES_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_ACCOUNTING_EXPENSES_DEFAULT_CURRENCY = 'INR' as const;
export const ADMIN_ACCOUNTING_EXPENSES_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;
export const ADMIN_ACCOUNTING_EXPENSES_AUTO_APPROVAL_LIMIT_MINOR = 200_000 as const;
export const ADMIN_ACCOUNTING_EXPENSES_AUTO_APPROVAL_LIMIT_BY_CURRENCY: Readonly<Record<string, number>> = {
  INR: 200_000,
  USD: 2_500,
  EUR: 2_500,
  GBP: 2_000,
  AED: 9_000,
  SGD: 3_500,
  AUD: 4_000,
  CAD: 3_500,
  JPY: 3_500,
  KRW: 30_000,
  BHD: 10_000,
  KWD: 8_000,
  OMR: 10_000,
};

/** Returns the currency-aware auto-approval ceiling in minor units; unconfigured currencies fail closed (0). */
export function resolveExpenseAutoApprovalLimitMinor(currency?: string): number {
  const code = currency?.trim().toUpperCase() || ADMIN_ACCOUNTING_EXPENSES_DEFAULT_CURRENCY;
  return Object.prototype.hasOwnProperty.call(ADMIN_ACCOUNTING_EXPENSES_AUTO_APPROVAL_LIMIT_BY_CURRENCY, code)
    ? ADMIN_ACCOUNTING_EXPENSES_AUTO_APPROVAL_LIMIT_BY_CURRENCY[code]!
    : 0;
}
export const ADMIN_ACCOUNTING_EXPENSES_OUTBOX_SCHEMA_VERSION = 1 as const;

export const ADMIN_ACCOUNTING_EXPENSE_STATUSES = [
  'PENDING_APPROVAL',
  'APPROVED',
  'REJECTED',
] as const;

export const ADMIN_ACCOUNTING_EXPENSE_MODES = [
  'CASH',
  'UPI',
  'CARD',
  'BANK',
  'BANK_TRANSFER',
] as const;

export const ADMIN_ACCOUNTING_EXPENSES_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    messageKey: 'errors.admin_accounting_expenses.validationFailed',
    defaultMessage: 'Expense request validation failed.',
  },
  BRANCH_NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ADMIN.ACCOUNTING_EXPENSES.BRANCH_NOT_FOUND',
    messageKey: 'errors.admin_accounting_expenses.branchNotFound',
    defaultMessage: 'Authorized branch was not found for this library.',
  },
  CATEGORY_NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ADMIN.ACCOUNTING_EXPENSES.CATEGORY_NOT_FOUND',
    messageKey: 'errors.admin_accounting_expenses.categoryNotFound',
    defaultMessage: 'Expense category was not found for this library.',
  },
  ACTOR_REQUIRED: {
    error: 'UNAUTHORIZED',
    errorCode: 'ADMIN.ACCOUNTING_EXPENSES.ACTOR_REQUIRED',
    messageKey: 'errors.admin_accounting_expenses.actorRequired',
    defaultMessage: 'Verified actor identity is required for expense approval.',
  },
  INVALID_DATE_RANGE: {
    error: 'VALIDATION_ERROR',
    errorCode: 'ADMIN.ACCOUNTING_EXPENSES.INVALID_DATE_RANGE',
    messageKey: 'errors.admin_accounting_expenses.invalidDateRange',
    defaultMessage: 'startDate must be on or before endDate.',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ADMIN.ACCOUNTING_EXPENSES.NOT_FOUND',
    messageKey: 'errors.admin_accounting_expenses.notFound',
    defaultMessage: 'Expense record not found.',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ADMIN.ACCOUNTING_EXPENSES.CONFLICT',
    messageKey: 'errors.admin_accounting_expenses.conflict',
    defaultMessage: 'Expense request has already been processed.',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ADMIN.ACCOUNTING_EXPENSES.DATABASE_UNAVAILABLE',
    messageKey: 'errors.admin_accounting_expenses.databaseUnavailable',
    defaultMessage: 'Database service is temporarily unavailable.',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_ERROR',
    errorCode: 'ADMIN.ACCOUNTING_EXPENSES.TRANSACTION_FAILED',
    messageKey: 'errors.admin_accounting_expenses.transactionFailed',
    defaultMessage: 'Unable to complete expense operation. Please try again.',
  },
} as const;

export const ADMIN_ACCOUNTING_EXPENSES_MESSAGES = {
  CATEGORIES_LISTED: 'messages.admin_accounting_expenses.categoriesListed',
  CATEGORY_CREATED: 'messages.admin_accounting_expenses.categoryCreated',
  CATEGORY_UPDATED: 'messages.admin_accounting_expenses.categoryUpdated',
  CATEGORY_DELETED: 'messages.admin_accounting_expenses.categoryDeleted',
  CATEGORIES_SEEDED: 'messages.admin_accounting_expenses.categoriesSeeded',
  KPIS_RETRIEVED: 'messages.admin_accounting_expenses.kpisRetrieved',
  LISTED: 'messages.admin_accounting_expenses.listed',
  CREATED: 'messages.admin_accounting_expenses.created',
  RETRIEVED: 'messages.admin_accounting_expenses.retrieved',
  UPDATED: 'messages.admin_accounting_expenses.updated',
  DELETED: 'messages.admin_accounting_expenses.deleted',
} as const;

export const ADMIN_ACCOUNTING_DEFAULT_EXPENSE_CATEGORY_PRESETS: ReadonlyArray<{ readonly name: string; readonly color: string }> = [
  { name: 'Electricity', color: '#f59e0b' },
  { name: 'Internet', color: '#6366f1' },
  { name: 'Rent', color: '#ef4444' },
  { name: 'Water', color: '#06b6d4' },
  { name: 'Cleaning', color: '#10b981' },
  { name: 'Maintenance', color: '#f97316' },
  { name: 'Stationery', color: '#8b5cf6' },
];
