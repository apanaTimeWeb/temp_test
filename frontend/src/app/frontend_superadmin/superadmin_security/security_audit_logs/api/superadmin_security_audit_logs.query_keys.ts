// RESPONSIBILITY: TanStack Query key factory for superadmin_security/security_audit_logs.
// FLOW: hooks -> query client cache isolation per filter set.

import type { SecurityAuditLogsFilterParams } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/types/superadmin_security_audit_logs.types';

export const SUPERADMIN_SECURITY_AUDIT_LOGS_QUERY_KEYS = {
  all: ['superadmin', 'superadmin_security', 'security_audit_logs'] as const,
  lists: () => [...SUPERADMIN_SECURITY_AUDIT_LOGS_QUERY_KEYS.all, 'list'] as const,
  list: (filters: SecurityAuditLogsFilterParams) =>
    [...SUPERADMIN_SECURITY_AUDIT_LOGS_QUERY_KEYS.lists(), filters] as const,
  scopedLists: (scope: string) =>
    [...SUPERADMIN_SECURITY_AUDIT_LOGS_QUERY_KEYS.all, scope, 'list'] as const,
  scopedList: (scope: string, filters: SecurityAuditLogsFilterParams) =>
    [...SUPERADMIN_SECURITY_AUDIT_LOGS_QUERY_KEYS.scopedLists(scope), filters] as const,
} as const;
