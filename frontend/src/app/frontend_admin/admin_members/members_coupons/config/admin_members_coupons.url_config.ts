/** Canonical UI route and explicit backend-contract status for members_coupons. */
export const ADMIN_COUPONS_ROOT = '/admin/admin_members/members_coupons' as const;

/** No dedicated browser detail route is implemented; records open inside the owning page. */
export const ADMIN_COUPONS_DETAIL: ((id: string) => string) | null = null;

export const ADMIN_COUPONS_API_LIST = '/api/v1/admin/members/coupons' as const;

export const ADMIN_COUPONS_API_DETAIL = (id: string): string =>
  `/api/v1/admin/members/coupons/${encodeURIComponent(id)}`;

export const ADMIN_COUPONS_URLS = {
  ROOT: ADMIN_COUPONS_ROOT,
  DETAIL: ADMIN_COUPONS_DETAIL,
  LIST: ADMIN_COUPONS_API_LIST,
  API_DETAIL: ADMIN_COUPONS_API_DETAIL,
} as const;

/** Canonical typed route contract owned by this autonomous submodule. */
export const ADMIN_MEMBERS_COUPONS_ROUTES = { ROOT: ADMIN_COUPONS_ROOT, DETAIL: ADMIN_COUPONS_DETAIL } as const;

/** Canonical API contract. */
export const ADMIN_MEMBERS_COUPONS_API = { LIST: ADMIN_COUPONS_API_LIST, DETAIL: ADMIN_COUPONS_API_DETAIL } as const;

/** Compatibility constant retained for existing route consumers; its value is unchanged. */
export const ADMIN_MEMBERS_COUPONS_CANONICAL_ROUTE = '/admin/admin_members/members_coupons' as const;
