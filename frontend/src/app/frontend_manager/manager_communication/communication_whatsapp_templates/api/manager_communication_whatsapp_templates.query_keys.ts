// RESPONSIBILITY: Tenant-, branch-, and user-scoped TanStack Query key factory for WhatsApp templates.

import type {
  ManagerWhatsappTemplatesKeyFilters,
  ManagerWhatsappTemplatesTenantScope,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';

export type { ManagerWhatsappTemplatesKeyFilters };

function normalizeScope(
  scopeOrLibraryId?: string | ManagerWhatsappTemplatesTenantScope,
): ManagerWhatsappTemplatesTenantScope {
  if (typeof scopeOrLibraryId === 'string') return { tenantId: scopeOrLibraryId };
  return scopeOrLibraryId ?? {};
}

export const MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS = {
  all: (scope: ManagerWhatsappTemplatesTenantScope = {}) =>
    [
      'manager',
      'communication',
      'whatsapp_templates',
      scope.tenantId ?? 'default',
      scope.branchId ?? 'default',
      scope.userId ?? 'default',
    ] as const,
  list: (
    scopeOrLibraryId?: string | ManagerWhatsappTemplatesTenantScope,
    filters?: ManagerWhatsappTemplatesKeyFilters,
  ) =>
    [
      ...MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.all(normalizeScope(scopeOrLibraryId)),
      'list',
      filters ?? {},
    ] as const,
  preview: (scopeOrLibraryId: string | ManagerWhatsappTemplatesTenantScope | undefined, id: string) =>
    [
      ...MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.all(normalizeScope(scopeOrLibraryId)),
      'preview',
      id,
    ] as const,
} as const;
