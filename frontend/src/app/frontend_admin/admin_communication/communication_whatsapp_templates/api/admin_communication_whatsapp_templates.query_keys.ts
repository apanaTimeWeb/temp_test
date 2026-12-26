export interface QueryTenantScope {
  role?: string | null;
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export interface AdminCommunicationWhatsappTemplatesFilters {
  category?: string;
  search?: string;
  dispatchMode?: string;
}

export function buildWhatsappTemplatesScopeKey(scope: QueryTenantScope): string {
  return [scope.role ?? 'admin', scope.libraryId ?? '', scope.branchId ?? '', scope.userId ?? ''].join('|');
}

export const adminCommunicationWhatsappTemplatesQueryKeys = {
  all: (scope: QueryTenantScope) =>
    [
      'admin',
      'communication',
      'whatsapp-templates',
      {
        role: scope.role ?? 'admin',
        libraryId: scope.libraryId ?? null,
        branchId: scope.branchId ?? null,
        userId: scope.userId ?? null,
      },
    ] as const,
  list: (scope: QueryTenantScope, filters?: AdminCommunicationWhatsappTemplatesFilters) =>
    [
      ...adminCommunicationWhatsappTemplatesQueryKeys.all(scope),
      'list',
      {
        category: filters?.category ?? 'ALL',
        search: filters?.search ?? '',
        dispatchMode: filters?.dispatchMode ?? 'ALL',
      },
    ] as const,
};
