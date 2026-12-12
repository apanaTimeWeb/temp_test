export const ADMIN_FINANCE_SECURITY_DEPOSITS_ROUTES = {
  ROOT: '/admin/finance/security-deposits',
} as const;

export const ADMIN_FINANCE_SECURITY_DEPOSITS_API = {
  LIST: '/api/v1/admin/finance/security-deposits',
  SETTLE: (depositId: string) =>
    `/api/v1/admin/finance/security-deposits/${encodeURIComponent(depositId)}/settle`,
} as const;
