export const ADMIN_FINANCE_SECURITY_DEPOSITS_ROUTES = {
  ROOT: '/admin/admin_finance/finance_security_deposits',
} as const;

export const ADMIN_FINANCE_SECURITY_DEPOSITS_API = {
  LIST: '/api/v1/admin/finance/security-deposits',
  MEMBERS: '/api/v1/admin/finance/security-deposits/members',
  SETTLE: (depositId: string) =>
    `/api/v1/admin/finance/security-deposits/${encodeURIComponent(depositId)}/settle`,
} as const;
