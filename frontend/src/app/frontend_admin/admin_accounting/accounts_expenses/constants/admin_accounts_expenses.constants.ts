// RESPONSIBILITY: Expense category, HTTP status, and structural skeleton constants owned by admin_accounting / accounts_expenses.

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
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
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
