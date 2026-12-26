/** Dedicated tenant-, branch-, role-, and user-scoped query-key registry for admin_members/members_coupons. */

export interface AdminCouponsQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string;
  readonly role?: string;
}

function normalizeScope(scope?: AdminCouponsQueryScope) {
  const base = {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
  };
  if (scope?.userId !== undefined || scope?.role !== undefined) {
    return {
      ...base,
      userId: scope?.userId ?? 'anon',
      role: scope?.role ?? 'admin',
    } as const;
  }
  return base;
}

export function buildCouponsScopeKey(scope?: AdminCouponsQueryScope): string {
  return `${scope?.role ?? 'admin'}|${scope?.userId ?? 'anon'}|${scope?.libraryId ?? 'all'}|${scope?.branchId ?? 'all'}`;
}

export const ADMIN_COUPONS_QUERY_KEYS = {
  all: ['admin_coupons'] as const,
  lists: (scope?: AdminCouponsQueryScope) =>
    [...ADMIN_COUPONS_QUERY_KEYS.all, 'list', normalizeScope(scope)] as const,
  list: (
    scope?: AdminCouponsQueryScope,
    filters?: Readonly<Record<string, string | number | boolean | undefined>>,
  ) => [...ADMIN_COUPONS_QUERY_KEYS.lists(scope), filters ?? {}] as const,
  details: (scope?: AdminCouponsQueryScope) =>
    [...ADMIN_COUPONS_QUERY_KEYS.all, 'detail', normalizeScope(scope)] as const,
  detail: (resourceId: string, scope?: AdminCouponsQueryScope) =>
    [...ADMIN_COUPONS_QUERY_KEYS.details(scope), resourceId] as const,
  kpis: (scope?: AdminCouponsQueryScope) =>
    [...ADMIN_COUPONS_QUERY_KEYS.all, 'kpis', normalizeScope(scope)] as const,
} as const;
