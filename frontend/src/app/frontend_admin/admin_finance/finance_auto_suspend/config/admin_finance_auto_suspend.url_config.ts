export const ADMIN_FINANCE_AUTO_SUSPEND_ROUTES = {
  ROOT: '/admin/finance/auto-suspend',
} as const;

export const ADMIN_FINANCE_AUTO_SUSPEND_API = {
  RULES: '/api/v1/admin/finance/auto-suspend/rules',
  EXECUTE: (branchId: string) =>
    `/api/v1/admin/finance/auto-suspend/execute/${encodeURIComponent(branchId)}`,
  MEMBERS: '/api/v1/admin/members',
  MEMBER_BY_ID: (memberId: string) =>
    `/api/v1/admin/members/${encodeURIComponent(memberId)}`,
} as const;
