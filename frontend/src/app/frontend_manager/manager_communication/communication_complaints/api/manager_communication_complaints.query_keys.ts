export interface ManagerCommunicationComplaintsKeyFilters {
  status?: string;
  search?: string;
}

export const MANAGER_COMMUNICATION_QUERY_KEYS = {
  all: ['manager', 'communication', 'complaints'] as const,
  notices: ['manager_complaints', 'notices'] as const,
  complaints: ['manager_complaints', 'complaints'] as const,
  list: (libraryId: string | undefined, filters?: ManagerCommunicationComplaintsKeyFilters) =>
    ['manager', 'communication', 'complaints', 'list', libraryId ?? 'active', filters ?? {}] as const,
  members: (libraryId: string | undefined) =>
    ['manager', 'communication', 'complaints', 'members', libraryId ?? 'active'] as const,
} as const;
