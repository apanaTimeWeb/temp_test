// RESPONSIBILITY: Expense category, HTTP status, and structural skeleton constants owned by admin_accounting / accounts_expenses.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_ACCOUNTING_EXPENSE_CATEGORIES = [
  'Electricity',
  'Utilities',
  'Maintenance',
  'Stationery',
  'Internet',
  'Cleaning',
  'Miscellaneous',
  'Rent',
  'Salary',
] as const;

export const ADMIN_ACCOUNTS_EXPENSES_HTTP_STATUS = {
  OK: StatusCodes.OK,
  CREATED: StatusCodes.CREATED,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  CONFLICT: StatusCodes.CONFLICT,
  UNPROCESSABLE_ENTITY: StatusCodes.UNPROCESSABLE_ENTITY,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
} as const;

export const ADMIN_ACCOUNTS_EXPENSES_SKELETON_KPIS = [
  'expense-skel-kpi-1',
  'expense-skel-kpi-2',
  'expense-skel-kpi-3',
  'expense-skel-kpi-4',
] as const;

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
export function resolveExpenseAutoApprovalLimitMinor(currency?: string | null): number {
  const code = String(currency ?? '').trim().toUpperCase() || 'INR';
  return Object.prototype.hasOwnProperty.call(ADMIN_ACCOUNTING_EXPENSES_AUTO_APPROVAL_LIMIT_BY_CURRENCY, code)
    ? ADMIN_ACCOUNTING_EXPENSES_AUTO_APPROVAL_LIMIT_BY_CURRENCY[code]!
    : 0;
}

export const ADMIN_ACCOUNTS_EXPENSES_SKELETON_ROWS = [
  'expense-skel-row-1',
  'expense-skel-row-2',
  'expense-skel-row-3',
  'expense-skel-row-4',
  'expense-skel-row-5',
] as const;
