/**
 * Canonical browser route and backend API contracts for admin_members/members_coupons.
 * Verified 1:1 against admin-members-coupons-{query,command}.controller.ts.
 * Rule 11: exports strictly ADMIN_MEMBERS_COUPONS_ROUTES and ADMIN_MEMBERS_COUPONS_API only.
 */
export const ADMIN_MEMBERS_COUPONS_ROUTES = {
  ROOT: '/admin/admin_members/members_coupons',
  DETAIL: null as ((id: string) => string) | null,
} as const;

export const ADMIN_MEMBERS_COUPONS_API = {
  LIST: '/api/v1/admin/members/coupons',
  KPIS: '/api/v1/admin/members/coupons/kpis',
  DETAIL: (id: string): string => `/api/v1/admin/members/coupons/${encodeURIComponent(id)}`,
} as const;
