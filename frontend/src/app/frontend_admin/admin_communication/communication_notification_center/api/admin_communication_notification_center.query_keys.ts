export interface QueryTenantScope {
  role?: string | null;
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export interface AdminCommunicationNotificationsListFilters {
  category?: string;
  search?: string;
  unreadOnly?: string;
}

export function buildNotificationCenterScopeKey(scope: QueryTenantScope): string {
  return [scope.role ?? 'admin', scope.libraryId ?? '', scope.branchId ?? '', scope.userId ?? ''].join('|');
}

export const adminCommunicationNotificationCenterQueryKeys = {
  all: (scope: QueryTenantScope) =>
    [
      'admin',
      'communication',
      'notifications',
      {
        role: scope.role ?? 'admin',
        libraryId: scope.libraryId ?? null,
        branchId: scope.branchId ?? null,
        userId: scope.userId ?? null,
      },
    ] as const,
  list: (scope: QueryTenantScope, filters?: AdminCommunicationNotificationsListFilters) =>
    [
      ...adminCommunicationNotificationCenterQueryKeys.all(scope),
      'list',
      {
        category: filters?.category ?? 'All',
        search: filters?.search ?? '',
        unreadOnly: filters?.unreadOnly ?? '0',
      },
    ] as const,
};
