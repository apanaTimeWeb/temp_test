// RESPONSIBILITY: Expense category, HTTP status, and structural skeleton constants owned by admin_accounting / accounts_expenses.

import { StatusCodes } from 'http-status-codes';

export const ADMIN_ACCOUNTING_EXPENSE_CATEGORIES = [
  'Electricity',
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
} as const;

export const ADMIN_ACCOUNTS_EXPENSES_SKELETON_KPIS = [
  'expense-skel-kpi-1',
  'expense-skel-kpi-2',
  'expense-skel-kpi-3',
  'expense-skel-kpi-4',
] as const;

export const ADMIN_ACCOUNTS_EXPENSES_SKELETON_ROWS = [
  'expense-skel-row-1',
  'expense-skel-row-2',
  'expense-skel-row-3',
  'expense-skel-row-4',
  'expense-skel-row-5',
] as const;
