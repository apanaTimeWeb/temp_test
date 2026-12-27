export interface QueryTenantScope {
  role?: string | null;
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export interface AdminCommunicationWhatsappLogsFilters {
  status?: string;
  messageType?: string;
  dispatchMode?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}

export function buildWhatsappLogsScopeKey(scope: QueryTenantScope): string {
  return [scope.role ?? 'admin', scope.libraryId ?? '', scope.branchId ?? '', scope.userId ?? ''].join('|');
}

export const adminCommunicationWhatsappLogsQueryKeys = {
  all: (scope: QueryTenantScope) =>
    [
      'admin',
      'communication',
      'whatsapp-logs',
      {
        role: scope.role ?? 'admin',
        libraryId: scope.libraryId ?? null,
        branchId: scope.branchId ?? null,
        userId: scope.userId ?? null,
      },
    ] as const,
  list: (scope: QueryTenantScope, filters?: AdminCommunicationWhatsappLogsFilters) =>
    [
      ...adminCommunicationWhatsappLogsQueryKeys.all(scope),
      'list',
      {
        status: filters?.status ?? 'All',
        messageType: filters?.messageType ?? 'All',
        dispatchMode: filters?.dispatchMode ?? 'All',
        dateFrom: filters?.dateFrom ?? '',
        dateTo: filters?.dateTo ?? '',
        search: filters?.search ?? '',
      },
    ] as const,
  summary: (scope: QueryTenantScope) =>
    [...adminCommunicationWhatsappLogsQueryKeys.all(scope), 'summary'] as const,
};
