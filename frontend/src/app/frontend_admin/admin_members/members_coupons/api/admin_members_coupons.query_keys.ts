/** Dedicated query-key registry for this autonomous submodule. */

export interface AdminCouponsQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
}

function normalizeScope(scope?: AdminCouponsQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
  } as const;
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
} as const;
