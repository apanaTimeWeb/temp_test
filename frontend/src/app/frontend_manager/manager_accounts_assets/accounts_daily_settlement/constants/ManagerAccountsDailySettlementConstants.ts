/** Module-owned constants and backend-aligned enums for manager accounts_daily_settlement. */

/** Backend DTO status allowlist for GET /api/v1/manager/accounts/daily-settlements */
export const SETTLEMENT_STATUS_VALUES = [
  'PENDING_APPROVAL',
  'APPROVED',
  'DISCREPANCY_FLAGGED',
  'PENDING',
  'SUBMITTED',
  'SETTLED',
  'VARIANCE',
] as const;

export const SETTLEMENT_SHIFT_FILTER_OPTIONS = [
  'all',
  'Morning',
  'Afternoon',
  'Evening',
  'Night',
  'Full Day',
] as const;

export const SETTLEMENT_STATUS_FILTER_OPTIONS = ['all', 'settled', 'pending', 'variance'] as const;

export const SETTLEMENT_TIME_HORIZONS = [
  'all',
  'today',
  'yesterday',
  'this_week',
  'this_month',
  'custom',
] as const;

export const SETTLEMENT_DEFAULT_PAGE_SIZE = 10;
export const SETTLEMENT_ALLOWED_PAGE_SIZES = [10, 25, 50] as const;
export const SETTLEMENT_MAX_QUERY_LIMIT = 100;
export const SETTLEMENT_SEARCH_DEBOUNCE_MS = 300;
export const SETTLEMENT_MAX_NAME_LENGTH = 120;
export const SETTLEMENT_MAX_NOTES_LENGTH = 500;
export const SETTLEMENT_MAX_BANK_REF_LENGTH = 100;

import { StatusCodes } from 'http-status-codes';

/** Named HTTP status constants mapped from http-status-codes (Rule 12). */
export const SETTLEMENT_HTTP_STATUS = {
  OK: StatusCodes.OK,
  BAD_GATEWAY: StatusCodes.BAD_GATEWAY,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
} as const;

export const SETTLEMENT_ERROR_CODES = {
  INVALID_RESPONSE_SCHEMA: 'INVALID_RESPONSE_SCHEMA',
  NETWORK_ERROR: 'NETWORK_ERROR',
  REQUEST_TIMEOUT: 'REQUEST_TIMEOUT',
  UNEXPECTED_ERROR: 'UNEXPECTED_ERROR',
} as const;

/** Preserved module-local option constants (non-API UI compatibility). */
export const MANAGER_ACCOUNTING_EXPENSE_CATEGORIES = [
  'Electricity',
  'Utilities',
  'Maintenance',
  'Stationery',
  'Internet',
  'Cleaning',
  'Salary',
  'Rent',
  'Miscellaneous',
] as const;

export const MANAGER_ACCOUNTING_PAYMENT_MODES = ['cash', 'upi', 'card', 'bank'] as const;

export type ManagerAccountsDailySettlementExpenseCategory = (typeof MANAGER_ACCOUNTING_EXPENSE_CATEGORIES)[number];
export type ManagerAccountsDailySettlementPaymentMode = (typeof MANAGER_ACCOUNTING_PAYMENT_MODES)[number];
