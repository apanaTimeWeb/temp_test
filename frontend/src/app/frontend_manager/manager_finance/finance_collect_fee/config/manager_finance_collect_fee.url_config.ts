/** Canonical route configuration owned by manager finance collect fee. */
const ROOT = '/frontend_manager/manager_finance/finance_collect_fee' as const;

export const MANAGER_FINANCE_COLLECT_FEE_ROUTES = {
  root: ROOT,
  COLLECT_FEE: `${ROOT}?${new URLSearchParams({ view: 'collect_fee' }).toString()}`,
} as const;

export const MANAGER_FINANCE_COLLECT_FEE_API = {
  COLLECT: '/api/v1/manager/finance/collect-fee' as const,
  STUDENT_LOOKUP: (query: string, page = 1, limit = 100) => {
    const qs = new URLSearchParams({ q: query, page: String(page), limit: String(limit) });
    return `/api/v1/manager/finance/collect-fee/lookup?${qs.toString()}`;
  },
  STUDENT_PLAN: (studentId: string) => `/api/v1/manager/finance/collect-fee/student/${encodeURIComponent(studentId)}/plan` as const,
  PAYMENT_MODES: '/api/v1/manager/finance/collect-fee/payment-modes' as const,
  VALIDATE_COUPON: (code: string, memberId?: string, amountMinor?: number) => {
    const qs = new URLSearchParams({ code: code.trim() });
    if (memberId && /^[0-9a-f]{8}-/i.test(memberId)) qs.set('memberId', memberId);
    if (typeof amountMinor === 'number' && Number.isFinite(amountMinor) && amountMinor >= 0) {
      qs.set('amountMinor', String(Math.round(amountMinor)));
    }
    return `/api/v1/manager/finance/collect-fee/coupons/validate?${qs.toString()}`;
  },
} as const;
