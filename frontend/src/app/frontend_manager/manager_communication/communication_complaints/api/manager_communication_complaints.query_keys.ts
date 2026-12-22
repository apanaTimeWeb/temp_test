// RESPONSIBILITY: Tenant-, branch-, and user-scoped TanStack Query key factory for manager complaints.

import type {
  ManagerCommunicationComplaintsKeyFilters,
  ManagerCommunicationComplaintsTenantScope,
} from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';

export type { ManagerCommunicationComplaintsKeyFilters };

export const MANAGER_COMMUNICATION_QUERY_KEYS = {
  all: (scope: ManagerCommunicationComplaintsTenantScope = {}) =>
    [
      'manager',
      'communication',
      'complaints',
      scope.tenantId ?? 'default',
      scope.branchId ?? 'default',
      scope.userId ?? 'default',
    ] as const,
  list: (
    scopeOrLibraryId?: string | ManagerCommunicationComplaintsTenantScope,
    filters?: ManagerCommunicationComplaintsKeyFilters,
  ) => {
    const scope: ManagerCommunicationComplaintsTenantScope =
      typeof scopeOrLibraryId === 'string'
        ? { tenantId: scopeOrLibraryId }
        : scopeOrLibraryId ?? {};
    return [
      ...MANAGER_COMMUNICATION_QUERY_KEYS.all(scope),
      'list',
      filters ?? {},
    ] as const;
  },
  members: (scopeOrLibraryId?: string | ManagerCommunicationComplaintsTenantScope) => {
    const scope: ManagerCommunicationComplaintsTenantScope =
      typeof scopeOrLibraryId === 'string'
        ? { tenantId: scopeOrLibraryId }
        : scopeOrLibraryId ?? {};
    return [
      ...MANAGER_COMMUNICATION_QUERY_KEYS.all(scope),
      'members',
    ] as const;
  },
} as const;
