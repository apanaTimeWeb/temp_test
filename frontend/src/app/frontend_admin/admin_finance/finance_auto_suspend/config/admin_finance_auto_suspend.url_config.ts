export const ADMIN_FINANCE_AUTO_SUSPEND_ROUTES = {
  ROOT: '/admin/admin_finance/finance_auto_suspend',
  SEATS_MATRIX: '/admin/admin_seats/seats_matrix',
} as const;

export const ADMIN_FINANCE_AUTO_SUSPEND_API = {
  RULES: '/api/v1/admin/finance/auto-suspend/rules',
  EXECUTE: (branchId: string) =>
    `/api/v1/admin/finance/auto-suspend/execute/${encodeURIComponent(branchId)}`,
  MEMBERS: '/api/v1/admin/finance/auto-suspend/members',
  MEMBER_BY_ID: (memberId: string) =>
    `/api/v1/admin/finance/auto-suspend/members/${encodeURIComponent(memberId)}/restore`,
} as const;
