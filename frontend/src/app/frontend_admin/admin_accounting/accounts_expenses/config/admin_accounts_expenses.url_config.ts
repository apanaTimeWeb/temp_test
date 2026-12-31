

// RESPONSIBILITY: Centralized route and live backend API contracts for admin_accounting / accounts_expenses.
// Owned by: admin / admin_accounting / accounts_expenses autonomous sub-module.
export const ADMIN_ACCOUNTS_EXPENSES_ROUTES = {
  route: '/admin/admin_accounting/accounts_expenses',
  create: '/admin/admin_accounting/accounts_expenses?view=add',
} as const;

export const ADMIN_ACCOUNTS_EXPENSES_API = {
  LIST: '/api/v1/admin/accounting/expenses',
  CATEGORIES: '/api/v1/admin/accounting/expenses/categories',
  CATEGORIES_SEED_DEFAULTS: '/api/v1/admin/accounting/expenses/categories/seed-defaults',
  CATEGORY_ITEM: (id: string) => `/api/v1/admin/accounting/expenses/categories/${encodeURIComponent(id)}`,
  DETAIL: (id: string) => `/api/v1/admin/accounting/expenses/${encodeURIComponent(id)}`,
  CREATE: '/api/v1/admin/accounting/expenses',
  APPROVAL: (id: string) => `/api/v1/admin/accounting/expenses/${encodeURIComponent(id)}/approval`,
  DELETE: (id: string) => `/api/v1/admin/accounting/expenses/${encodeURIComponent(id)}`,
} as const;
