// RESPONSIBILITY: Module constants for security-threats (table name, permissions, pagination/validation bounds).
// FLOW: service/repository/controllers/dto -> superadmin-security-threats-constants.ts

export const SUPERADMIN_SECURITY_THREATS_CONSTANTS = {
  MODULE_KEY: 'security-threats',
  TABLE_NAME: 'public.superadmin_security_threats_records',
  BASE_PATHS: ['superadmin/security/threats', 'api/v1/superadmin/security/threats'] as const,
  PERMISSIONS: {
    VIEW: ['superadmin.security.threats.view', '*'] as const,
    WRITE: ['superadmin.security.threats.create', 'superadmin.security.threats.manage', '*'] as const,
  },
  PAGINATION: {
    DEFAULT_PAGE: 1,
    MAX_PAGE: 1000,
    DEFAULT_LIMIT: 25,
    MAX_LIMIT: 100,
  },
  VALIDATION: {
    MAX_SEARCH_LENGTH: 120,
    MIN_DESCRIPTION_LENGTH: 3,
    MAX_DESCRIPTION_LENGTH: 500,
    MAX_EMAIL_LENGTH: 160,
    MAX_REASON_LENGTH: 120,
    MAX_ID_LENGTH: 128,
  },
  ALLOWED_FORMATS: ['json', 'rag'] as const,
  UUID_REGEX: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;
