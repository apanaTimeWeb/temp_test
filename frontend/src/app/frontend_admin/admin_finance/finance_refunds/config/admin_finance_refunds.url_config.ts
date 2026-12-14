export const ADMIN_FINANCE_REFUNDS_ROUTES = {
  ROOT: '/admin/admin_finance/finance_refunds',
} as const;

export const ADMIN_FINANCE_REFUNDS_API = {
  LIST: '/api/v1/admin/finance/refunds',
  UPDATE_STATUS: (id: string) =>
    `/api/v1/admin/finance/refunds/${encodeURIComponent(id)}/status`,
} as const;
