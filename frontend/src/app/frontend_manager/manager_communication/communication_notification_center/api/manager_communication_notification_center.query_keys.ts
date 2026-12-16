export interface ManagerNotificationCenterKeyFilters {
  category?: string;
  search?: string;
}

export const MANAGER_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS = {
  all: ['manager', 'communication', 'notification_center'] as const,
  list: (libraryId: string | undefined, filters?: ManagerNotificationCenterKeyFilters) =>
    ['manager', 'communication', 'notification_center', 'list', libraryId ?? 'active', filters ?? {}] as const,
  members: (libraryId: string | undefined) =>
    ['manager', 'communication', 'notification_center', 'members', libraryId ?? 'active'] as const,
  quickTemplates: (libraryId: string | undefined) =>
    ['manager', 'communication', 'notification_center', 'quick_templates', libraryId ?? 'active'] as const,
} as const;
