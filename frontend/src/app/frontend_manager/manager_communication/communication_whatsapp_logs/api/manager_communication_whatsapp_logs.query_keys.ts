export interface ManagerWhatsappLogsKeyFilters {
  status?: string;
  search?: string;
}

export const MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS = {
  all: ['manager', 'communication', 'whatsapp_logs'] as const,
  list: (libraryId: string | undefined, filters?: ManagerWhatsappLogsKeyFilters) =>
    ['manager', 'communication', 'whatsapp_logs', 'list', libraryId ?? 'active', filters ?? {}] as const,
} as const;
