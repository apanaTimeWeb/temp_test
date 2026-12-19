export interface QueryTenantScope {
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export interface AdminCommunicationNotificationsListFilters {
  category?: string;
  search?: string;
}

export const adminCommunicationNotificationCenterQueryKeys = {
  all: (scope: QueryTenantScope) =>
    ['admin', 'communication', 'notifications', { libraryId: scope.libraryId ?? null, branchId: scope.branchId ?? null }] as const,
  list: (scope: QueryTenantScope, filters?: AdminCommunicationNotificationsListFilters) =>
    [
      ...adminCommunicationNotificationCenterQueryKeys.all(scope),
      'list',
      {
        category: filters?.category ?? 'All',
        search: filters?.search ?? '',
      },
    ] as const,
};
