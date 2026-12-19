export interface QueryTenantScope {
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export interface AdminCommunicationWhatsappLogsFilters {
  status?: string;
  messageType?: string;
  search?: string;
}

export const adminCommunicationWhatsappLogsQueryKeys = {
  all: (scope: QueryTenantScope) =>
    ['admin', 'communication', 'whatsapp-logs', { libraryId: scope.libraryId ?? null, branchId: scope.branchId ?? null }] as const,
  list: (scope: QueryTenantScope, filters?: AdminCommunicationWhatsappLogsFilters) =>
    [
      ...adminCommunicationWhatsappLogsQueryKeys.all(scope),
      'list',
      {
        status: filters?.status ?? 'All',
        messageType: filters?.messageType ?? 'All',
        search: filters?.search ?? '',
      },
    ] as const,
};
