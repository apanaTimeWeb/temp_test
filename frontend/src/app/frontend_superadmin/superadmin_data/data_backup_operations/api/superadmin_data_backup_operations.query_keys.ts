// api/superadmin_data_backup_operations.query_keys.ts
export const SUPERADMIN_DATA_BACKUP_OPERATIONS_QUERY_KEYS = {
  all: ['superadmin_data_backup_operations'] as const,
  scopedAll: (scope: string) => [...SUPERADMIN_DATA_BACKUP_OPERATIONS_QUERY_KEYS.all, scope] as const,
  schedules: () => [...SUPERADMIN_DATA_BACKUP_OPERATIONS_QUERY_KEYS.all, 'schedules'] as const,
  scopedSchedules: (scope: string) => [...SUPERADMIN_DATA_BACKUP_OPERATIONS_QUERY_KEYS.scopedAll(scope), 'schedules'] as const,
  schedule: (id: string) => [...SUPERADMIN_DATA_BACKUP_OPERATIONS_QUERY_KEYS.schedules(), id] as const,
  scopedSchedule: (scope: string, id: string) => [...SUPERADMIN_DATA_BACKUP_OPERATIONS_QUERY_KEYS.scopedSchedules(scope), id] as const,
};
