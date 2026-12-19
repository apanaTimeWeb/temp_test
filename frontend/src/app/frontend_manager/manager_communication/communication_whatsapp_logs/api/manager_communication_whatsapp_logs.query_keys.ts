// RESPONSIBILITY: Tenant-, branch-, and user-scoped TanStack Query key factory for WhatsApp logs.

import type {
  ManagerWhatsappLogsKeyFilters,
  ManagerWhatsappLogsTenantScope,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/types/ManagerCommunicationWhatsappLogsComponentTypes';

export type { ManagerWhatsappLogsKeyFilters };

function normalizeScope(
  scopeOrLibraryId?: string | ManagerWhatsappLogsTenantScope,
): ManagerWhatsappLogsTenantScope {
  if (typeof scopeOrLibraryId === 'string') return { tenantId: scopeOrLibraryId };
  return scopeOrLibraryId ?? {};
}

export const MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS = {
  all: (scope: ManagerWhatsappLogsTenantScope = {}) =>
    [
      'manager',
      'communication',
      'whatsapp_logs',
      scope.tenantId ?? 'default',
      scope.branchId ?? 'default',
      scope.userId ?? 'default',
    ] as const,
  list: (
    scopeOrLibraryId?: string | ManagerWhatsappLogsTenantScope,
    filters?: ManagerWhatsappLogsKeyFilters,
  ) =>
    [
      ...MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.all(normalizeScope(scopeOrLibraryId)),
      'list',
      filters ?? {},
    ] as const,
} as const;
