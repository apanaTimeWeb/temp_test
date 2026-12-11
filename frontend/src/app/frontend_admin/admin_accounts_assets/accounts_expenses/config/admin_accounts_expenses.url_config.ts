

// Owned by: admin / admin_accounts_assets / accounts_expenses autonomous sub-module.
// No backend endpoint contract is supplied for this demo-only ledger; do not invent one.
export const ADMIN_ACCOUNTS_EXPENSES_ROUTES = {
  route: '/admin/admin_accounts_assets/accounts_expenses',
  create: '/admin/admin_accounts_assets/accounts_expenses?view=add',
} as const;

export const ADMIN_ACCOUNTS_EXPENSES_API = {
  LIST: '/api/v1/admin/accounting/expenses',
  CREATE: '/api/v1/admin/accounting/expenses',
  APPROVE: (id: string) => `/api/v1/admin/accounting/expenses/${encodeURIComponent(id)}/approve`,
  REJECT: (id: string) => `/api/v1/admin/accounting/expenses/${encodeURIComponent(id)}/reject`,
} as const;

export const ADMIN_ACCOUNTING_EXPENSE_CATEGORIES = [
  'Electricity', 'Maintenance', 'Stationery', 'Internet', 'Cleaning', 'Miscellaneous', 'Rent', 'Salary',
] as const;
