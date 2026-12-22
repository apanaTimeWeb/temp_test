// RESPONSIBILITY: Route prefix, permission codes, and pagination bounds for system-audit-logs.
// FLOW: Controller | Service | DTO | Repository -> superadmin-system-audit-logs-constants.ts

export const SUPERADMIN_SYSTEM_AUDIT_LOGS_MODULE = 'superadmin-system-audit-logs' as const;
export const SUPERADMIN_SYSTEM_AUDIT_LOGS_ROUTE_PREFIX = 'superadmin/system/audit-logs' as const;

export const SUPERADMIN_SYSTEM_AUDIT_LOGS_PERMISSIONS = {
  VIEW: 'superadmin.system.audit_logs.view',
} as const;

export const SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS = {
  DEFAULT_PAGE: 1,
  MAX_PAGE: 10000,
  DEFAULT_LIMIT: 25,
  MAX_LIMIT: 200,
  MAX_SEARCH_LENGTH: 200,
  MAX_ACTION_LENGTH: 120,
  MAX_ID_LENGTH: 64,
} as const;
