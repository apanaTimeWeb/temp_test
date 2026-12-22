// RESPONSIBILITY: Module constants for security-password-policy (keys, permissions, bounds, defaults).
// FLOW: service/repository/controllers/dto -> superadmin-security-password-policy-constants.ts

import type { SuperadminSecurityPasswordPolicyRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-types/superadmin-security-password-policy-types.js';

export const SUPERADMIN_SECURITY_PASSWORD_POLICY_CONSTANTS = {
  MODULE_KEY: 'security-password-policy',
  BASE_PATHS: ['superadmin/security/password-policy', 'api/v1/superadmin/security/password-policy'] as const,
  DEFAULT_POLICY_KEY: 'default',
  PERMISSIONS: {
    VIEW: 'superadmin.security.password_policy.view',
    UPDATE: 'superadmin.security.password_policy.update',
  },
  BOUNDS: {
    MIN_LENGTH: 8,
    MAX_LENGTH: 128,
    MIN_EXPIRY: 1,
    MAX_EXPIRY: 365,
    MIN_HISTORY: 1,
    MAX_HISTORY: 24,
  },
  ALLOWED_FORMATS: ['json', 'rag'] as const,
  ALLOWED_ALGORITHMS: ['Argon2id', 'bcrypt'] as const,
  DEFAULT_VALUES: {
    upper: true,
    symbol: true,
    length: 12,
    expiry: 90,
    requireNumbers: true,
    requireLowercase: true,
    preventHistoryCount: 5,
    hashingAlgorithm: 'Argon2id',
  } satisfies Omit<SuperadminSecurityPasswordPolicyRecord, 'updatedAt'>,
  UUID_REGEX: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;
