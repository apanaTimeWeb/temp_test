export interface QueryTenantScope {
  libraryId?: string | null;
}

export interface AdminCommunicationWhatsappTemplatesFilters {
  category?: string;
  search?: string;
}

export const adminCommunicationWhatsappTemplatesQueryKeys = {
  all: (scope: QueryTenantScope) =>
    ['admin', 'communication', 'whatsapp-templates', { libraryId: scope.libraryId ?? null }] as const,
  list: (scope: QueryTenantScope, filters?: AdminCommunicationWhatsappTemplatesFilters) =>
    [
      ...adminCommunicationWhatsappTemplatesQueryKeys.all(scope),
      'list',
      {
        category: filters?.category ?? 'ALL',
        search: filters?.search ?? '',
      },
    ] as const,
};
