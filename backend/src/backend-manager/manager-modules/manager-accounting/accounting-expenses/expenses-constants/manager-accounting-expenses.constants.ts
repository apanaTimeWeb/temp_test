// RESPONSIBILITY: Constants, enums, rate tiers, canonical events, and error codes for manager branch expenses (Rules 5, 50, 64, 95).
// FLOW: accounting-expenses controllers | services | repositories | exceptions | dto -> manager-accounting-expenses.constants.ts

export enum ManagerExpensePaymentMode {
  CASH = 'CASH',
  UPI = 'UPI',
  CARD = 'CARD',
  BANK = 'BANK',
}

export enum ManagerExpenseApprovalStatus {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export const MANAGER_EXPENSE_STATUS_FILTER_VALUES = [
  'PENDING_APPROVAL',
  'APPROVED',
  'REJECTED',
  // Legacy frontend filter aliases mapped safely to live PG enum values (Rule 67 backward compat)
  'PAID',
  'SETTLED',
] as const;

export type ManagerExpenseStatusFilter = (typeof MANAGER_EXPENSE_STATUS_FILTER_VALUES)[number];

export const MANAGER_EXPENSE_STATUS_ALIAS_MAP: Readonly<Record<ManagerExpenseStatusFilter, readonly ManagerExpenseApprovalStatus[]>> = {
  PENDING_APPROVAL: [ManagerExpenseApprovalStatus.PENDING_APPROVAL],
  APPROVED: [ManagerExpenseApprovalStatus.APPROVED],
  REJECTED: [ManagerExpenseApprovalStatus.REJECTED],
  PAID: [ManagerExpenseApprovalStatus.APPROVED],
  SETTLED: [ManagerExpenseApprovalStatus.APPROVED],
};

export const MANAGER_EXPENSES_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const MANAGER_EXPENSES_DEFAULT_CURRENCY = 'INR';
export const MANAGER_EXPENSES_MAX_EXPORT_ROWS = 1000;
export const MANAGER_EXPENSES_EXPORT_PAGE_SIZE = 100;
export const MANAGER_EXPENSES_OUTBOX_SCHEMA_VERSION = 1;
export const MANAGER_EXPENSES_MAX_AMOUNT_MINOR = 1_000_000_000;
export const MANAGER_EXPENSES_CATEGORY_MAX_LEN = 80;
export const MANAGER_EXPENSES_DESCRIPTION_MAX_LEN = 255;

export const MANAGER_EXPENSES_RATE_TIERS = {
  READ: 'MANAGER_ACCOUNTING_READ',
  WRITE: 'MANAGER_ACCOUNTING_WRITE',
  EXPORT: 'MANAGER_ACCOUNTING_EXPORT',
} as const;

/** Registered canonical Rule 50 events matching src/core/event-registry.constants.ts. */
export const MANAGER_EXPENSES_EVENTS = {
  CREATED: 'ACCOUNTING.EXPENSE.CREATED',
  DELETED: 'ACCOUNTING.EXPENSE.DELETED',
} as const;

export const MANAGER_EXPENSES_MESSAGES = {
  LISTED: 'messages.manager_accounting_expenses.listed',
  EXPORTED: 'messages.manager_accounting_expenses.exported',
  CREATED: 'messages.manager_accounting_expenses.created',
  DELETED: 'messages.manager_accounting_expenses.deleted',
  BRANCH_CONTEXT: 'messages.manager_accounting_expenses.branchContext',
} as const;

export const MANAGER_EXPENSES_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'ACCOUNTING.EXPENSE.VALIDATION_FAILED',
    messageKey: 'errors.manager_accounting_expenses.validationFailed',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'ACCOUNTING.EXPENSE.FORBIDDEN',
    messageKey: 'errors.manager_accounting_expenses.forbidden',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ACCOUNTING.EXPENSE.NOT_FOUND',
    messageKey: 'errors.manager_accounting_expenses.notFound',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ACCOUNTING.EXPENSE.CONFLICT',
    messageKey: 'errors.manager_accounting_expenses.conflict',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ACCOUNTING.EXPENSE.DB_UNAVAILABLE',
    messageKey: 'errors.manager_accounting_expenses.databaseUnavailable',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'ACCOUNTING.EXPENSE.TX_FAILED',
    messageKey: 'errors.manager_accounting_expenses.transactionFailed',
  },
} as const;
