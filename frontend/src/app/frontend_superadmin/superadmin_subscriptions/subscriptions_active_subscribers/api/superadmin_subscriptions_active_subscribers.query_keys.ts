// RESPONSIBILITY: Define the typed, session/tenant-scoped query-key registry for subscriptions_active_subscribers.
// FLOW: Feature query hooks -> superadmin_subscriptions_active_subscribers.query_keys.ts -> TanStack Query v5 cache keys.

export interface ActiveSubscribersQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

export const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS = {
  all: ['superadmin', 'superadmin_subscriptions', 'subscriptions_active_subscribers'] as const,
  scopedAll: (scope: ActiveSubscribersQueryScope) =>
    [
      'superadmin',
      'superadmin_subscriptions',
      'subscriptions_active_subscribers',
      scope.tenantId ?? 'platform',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  lists: () => [...SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS.all, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) =>
    [...SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS.lists(), filters] as const,
  scopedList: (
    scope: ActiveSubscribersQueryScope,
    filters: Readonly<Record<string, string | number | boolean | null | undefined>>,
  ) => [...SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS.scopedAll(scope), 'list', filters] as const,
  details: () => [...SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS.details(), id] as const,
  scopedDetail: (scope: ActiveSubscribersQueryScope, id: string) =>
    [...SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS.scopedAll(scope), 'detail', id] as const,
} as const;
