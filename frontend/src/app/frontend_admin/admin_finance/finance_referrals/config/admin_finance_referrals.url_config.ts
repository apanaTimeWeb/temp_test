export const ADMIN_FINANCE_REFERRALS_ROUTES = {
  ROOT: '/admin/admin_finance/finance_referrals',
} as const;

export const ADMIN_FINANCE_REFERRALS_API = {
  LIST: '/api/v1/admin/finance/referrals',
  ISSUE_VOUCHER: (referralId: string) =>
    `/api/v1/admin/finance/referrals/${encodeURIComponent(referralId)}/vouchers`,
  DELETE: (referralId: string) =>
    `/api/v1/admin/finance/referrals/${encodeURIComponent(referralId)}`,
} as const;
