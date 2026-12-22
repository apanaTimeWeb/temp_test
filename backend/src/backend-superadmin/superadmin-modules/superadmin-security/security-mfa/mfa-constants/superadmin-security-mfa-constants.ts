// RESPONSIBILITY: Module constants for security-mfa (keys, permissions, pagination bounds, defaults).
// FLOW: service/repository/controllers/dto -> superadmin-security-mfa-constants.ts

import type { MfaMethodCode, SuperadminSecurityMfaPolicyRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-types/superadmin-security-mfa-types.js';

export const SUPERADMIN_SECURITY_MFA_CONSTANTS = {
  MODULE_KEY: 'security-mfa',
  BASE_PATHS: ['superadmin/security/mfa', 'api/v1/superadmin/security/mfa'] as const,
  DEFAULT_POLICY_KEY: 'default',
  RECOVERY_CODES_KEY: 'recovery-codes',
  ENROLLMENT_PREFIX: 'enrollment:',
  PERMISSIONS: {
    VIEW: 'superadmin.security.mfa.view',
    UPDATE: 'superadmin.security.mfa.update',
  },
  PAGINATION: {
    DEFAULT_PAGE: 1,
    MAX_PAGE: 10000,
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 100,
  },
  VALIDATION: {
    MAX_SEARCH_LENGTH: 100,
    MAX_ENROLLMENT_ID_LENGTH: 128,
    MIN_GRACE_LOGINS: 0,
    MAX_GRACE_LOGINS: 5,
    RECOVERY_CODE_COUNT: 10,
  },
  ALLOWED_FORMATS: ['json', 'rag'] as const,
  ALLOWED_METHODS: ['TOTP', 'SMS_OTP', 'EMAIL_OTP', 'WEBAUTHN'] as const satisfies readonly MfaMethodCode[],
  DEFAULT_VALUES: {
    enabled: true,
    enforcedForSuperadmin: true,
    enforcedForLibraryAdmin: false,
    stepUpAuth: true,
    allowedMethods: ['TOTP', 'EMAIL_OTP'] as readonly MfaMethodCode[],
    graceLogins: 2,
  } satisfies Omit<SuperadminSecurityMfaPolicyRecord, 'updatedAt'>,
} as const;
