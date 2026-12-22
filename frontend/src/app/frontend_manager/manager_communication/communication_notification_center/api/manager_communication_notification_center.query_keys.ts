// RESPONSIBILITY: Tenant-, branch-, and user-scoped TanStack Query key factory for notification center.

import type {
  ManagerNotificationCenterKeyFilters,
  ManagerNotificationCenterTenantScope,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';

export type { ManagerNotificationCenterKeyFilters };

function normalizeScope(
  scopeOrLibraryId?: string | ManagerNotificationCenterTenantScope,
): ManagerNotificationCenterTenantScope {
  if (typeof scopeOrLibraryId === 'string') return { tenantId: scopeOrLibraryId };
  return scopeOrLibraryId ?? {};
}

export const MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS = {
  all: (scope: ManagerNotificationCenterTenantScope = {}) =>
    [
      'manager',
      'communication',
      'notification_center',
      scope.tenantId ?? 'default',
      scope.branchId ?? 'default',
      scope.userId ?? 'default',
    ] as const,
  list: (
    scopeOrLibraryId?: string | ManagerNotificationCenterTenantScope,
    filters?: ManagerNotificationCenterKeyFilters,
  ) =>
    [
      ...MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.all(normalizeScope(scopeOrLibraryId)),
      'list',
      filters ?? {},
    ] as const,
  members: (scopeOrLibraryId?: string | ManagerNotificationCenterTenantScope) =>
    [
      ...MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.all(normalizeScope(scopeOrLibraryId)),
      'members',
    ] as const,
  quickTemplates: (scopeOrLibraryId?: string | ManagerNotificationCenterTenantScope) =>
    [
      ...MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.all(normalizeScope(scopeOrLibraryId)),
      'quick_templates',
    ] as const,
} as const;
