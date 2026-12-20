// RESPONSIBILITY: Module constants for security-overview (routes, permissions, limits, allowed formats).
// FLOW: service/repository/controller -> superadmin-security-overview-constants.ts

export const SUPERADMIN_SECURITY_OVERVIEW_CONSTANTS = {
  MODULE_KEY: 'security-overview',
  BASE_PATHS: ['superadmin/security/overview', 'api/v1/superadmin/security/overview'] as const,
  PERMISSIONS: {
    VIEW: 'superadmin.security.overview.view',
  },
  LIMITS: {
    MAX_THREAT_EVENTS: 50,
    MAX_LIBRARIES: 100,
    MAX_ADMIN_ACCOUNTS: 100,
    MIN_IMPERSONATION_REASON_LENGTH: 10,
    MAX_IMPERSONATION_REASON_LENGTH: 200,
    MAX_AUDIT_REASON_PREVIEW: 120,
  },
  ALLOWED_FORMATS: ['json', 'rag'] as const,
  UUID_REGEX: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;
