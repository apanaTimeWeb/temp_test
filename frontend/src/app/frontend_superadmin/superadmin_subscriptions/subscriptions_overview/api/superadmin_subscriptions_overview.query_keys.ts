// RESPONSIBILITY: Define the typed, tenant/session-aware query-key registry for subscriptions_overview.
// FLOW: Feature query/mutation hooks -> superadmin_subscriptions_overview.query_keys.ts -> TanStack Query v5 cache keys.

export interface SubscriptionsOverviewQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

/**
 * Canonical query-key namespace for the subscriptions_overview leaf.
 * Includes `scopedAll` / `scopedList` / `scopedDetail` for session/tenant isolation (Rule 8 & Rule 18).
 */
export const SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS = {
  /** Prefix for every query owned by this leaf. */
  all: ['superadmin', 'superadmin_subscriptions', 'subscriptions_overview'] as const,
  /** Tenant/session-scoped prefix preventing cross-user or cross-tenant cache bleed. */
  scopedAll: (scope: SubscriptionsOverviewQueryScope) =>
    [
      'superadmin',
      'superadmin_subscriptions',
      'subscriptions_overview',
      scope.tenantId ?? 'platform',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  /** Prefix for list queries owned by this leaf. */
  lists: () => [...SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.all, 'list'] as const,
  /** Key for a list query with typed, serializable filter values. */
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) =>
    [...SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.lists(), filters] as const,
  /** Scoped list key binding active session/tenant identity with query filters. */
  scopedList: (
    scope: SubscriptionsOverviewQueryScope,
    filters: Readonly<Record<string, string | number | boolean | null | undefined>>,
  ) => [...SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.scopedAll(scope), 'list', filters] as const,
  /** Prefix for detail queries owned by this leaf. */
  details: () => [...SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.all, 'detail'] as const,
  /** Key for a detail query for a stable record identifier. */
  detail: (id: string) => [...SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.details(), id] as const,
  /** Scoped detail key binding active session/tenant identity with record ID. */
  scopedDetail: (scope: SubscriptionsOverviewQueryScope, id: string) =>
    [...SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.scopedAll(scope), 'detail', id] as const,
} as const;
