// RESPONSIBILITY: Define the typed, session/tenant-scoped query-key registry for plans_promotions.
// FLOW: Feature query hooks -> superadmin_plans_promotions.query_keys.ts -> TanStack Query v5 cache keys.

export interface PlansPromotionsQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

export const SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS = {
  all: ['superadmin', 'superadmin_plans', 'plans_promotions'] as const,
  scopedAll: (scope: PlansPromotionsQueryScope) =>
    [
      'superadmin',
      'superadmin_plans',
      'plans_promotions',
      scope.tenantId ?? 'platform',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  lists: () => [...SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.all, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) =>
    [...SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.lists(), filters] as const,
  scopedList: (
    scope: PlansPromotionsQueryScope,
    filters: Readonly<Record<string, string | number | boolean | null | undefined>>,
  ) => [...SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.scopedAll(scope), 'list', filters] as const,
  details: () => [...SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.details(), id] as const,
  scopedDetail: (scope: PlansPromotionsQueryScope, id: string) =>
    [...SUPERADMIN_PLANS_PROMOTIONS_QUERY_KEYS.scopedAll(scope), 'detail', id] as const,
} as const;
