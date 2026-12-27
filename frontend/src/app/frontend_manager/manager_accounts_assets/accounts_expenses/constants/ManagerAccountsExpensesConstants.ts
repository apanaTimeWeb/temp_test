/** Module-owned allowed values and backend DTO bounds for manager accounts_expenses. */
export const MANAGER_ACCOUNTING_EXPENSE_CATEGORIES = [
  'Electricity', 'Utilities', 'Maintenance', 'Stationery', 'Internet', 'Cleaning', 'Salary', 'Rent', 'Miscellaneous',
] as const;

export const MANAGER_ACCOUNTING_PAYMENT_MODES = ['cash', 'upi', 'card', 'bank'] as const;

export const MANAGER_EXPENSE_SOURCES = ['petty_cash', 'bank_direct'] as const;

export const MANAGER_EXPENSE_STATUS_VALUES = [
  'PENDING_APPROVAL',
  'APPROVED',
  'REJECTED',
  'PAID',
  'SETTLED',
] as const;

export const MANAGER_EXPENSES_TIME_HORIZONS = [
  'all',
  'today',
  'this_week',
  'this_month',
  'custom',
] as const;

import { StatusCodes } from 'http-status-codes';

/** Named HTTP status constants mapped from http-status-codes (Rule 12). */
export const MANAGER_EXPENSES_HTTP_STATUS = {
  OK: StatusCodes.OK,
  CREATED: StatusCodes.CREATED,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  BAD_GATEWAY: StatusCodes.BAD_GATEWAY,
} as const;

export const MANAGER_EXPENSES_ERROR_CODES = {
  INVALID_RESPONSE_SCHEMA: 'INVALID_RESPONSE_SCHEMA',
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  REQUEST_FAILED: 'REQUEST_FAILED',
} as const;

/** Exact limits matching backend CreateManagerExpenseDto and ManagerExpensesQueryDto. */
export const MANAGER_EXPENSES_LIMITS = {
  MAX_QUERY_LIMIT: 100,
  DEFAULT_QUERY_LIMIT: 100,
  CATEGORY_NAME_MAX: 80,
  DESCRIPTION_MAX: 255,
  AMOUNT_MINOR_MIN: 1,
  AMOUNT_MINOR_MAX: 1_000_000_000,
  MODE_MAX: 32,
  PAID_BY_MAX: 120,
  VENDOR_NAME_MAX: 120,
  VOUCHER_NO_MAX: 64,
  RECEIPT_URL_MAX: 500,
  NOTES_MAX: 500,
  SEARCH_MAX: 100,
  SEARCH_DEBOUNCE_MS: 300,
} as const;

export type ManagerAccountsExpensesExpenseCategory = (typeof MANAGER_ACCOUNTING_EXPENSE_CATEGORIES)[number];
export type ManagerAccountsExpensesPaymentMode = (typeof MANAGER_ACCOUNTING_PAYMENT_MODES)[number];
export type ManagerAccountsExpensesSource = (typeof MANAGER_EXPENSE_SOURCES)[number];
export type ManagerAccountsExpensesStatus = (typeof MANAGER_EXPENSE_STATUS_VALUES)[number];
export type ManagerExpensesTimeHorizon = (typeof MANAGER_EXPENSES_TIME_HORIZONS)[number];
