// FLOW: Feature form/API boundary -> superadmin_security/security_login_security/schemas/SuperadminSecurityLoginSecurityPolicySchema.ts -> parsed/validated input -> typed feature action.
/** Responsibility: Superadmin Security Policy Schema; defines runtime validation for the named module contract. */
import { z } from 'zod';

export const SUPERADMIN_SECURITY_LOGIN_SCHEMA = z.object(
  {
    maxFailed: z
      .number({
        required_error: 'SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER',
        invalid_type_error: 'SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER',
      })
      .int('SUPERADMIN_SECURITY.VALIDATION.ENTER_A_WHOLE_NUMBER')
      .min(1, 'SUPERADMIN_SECURITY.VALIDATION.AT_LEAST_ONE_FAILED_ATTEMPT')
      .max(20, 'SUPERADMIN_SECURITY.VALIDATION.FAILED_ATTEMPTS_CANNOT_EXCEED_20'),
    lockDuration: z
      .number({
        required_error: 'SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER',
        invalid_type_error: 'SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER',
      })
      .int('SUPERADMIN_SECURITY.VALIDATION.ENTER_A_WHOLE_NUMBER')
      .min(1, 'SUPERADMIN_SECURITY.VALIDATION.LOCK_DURATION_MUST_BE_AT_LEAST_ONE_MINUTE')
      .max(1440, 'SUPERADMIN_SECURITY.VALIDATION.LOCK_DURATION_CANNOT_EXCEED_1440_MINUTES'),
    sessionTimeout: z
      .number({
        required_error: 'SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER',
        invalid_type_error: 'SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER',
      })
      .int('SUPERADMIN_SECURITY.VALIDATION.ENTER_A_WHOLE_NUMBER')
      .min(1, 'SUPERADMIN_SECURITY.VALIDATION.SESSION_TIMEOUT_MUST_BE_AT_LEAST_ONE_MINUTE')
      .max(10080, 'SUPERADMIN_SECURITY.VALIDATION.SESSION_TIMEOUT_CANNOT_EXCEED_10080_MINUTES'),
    forceLogout: z.boolean({
      required_error: 'SUPERADMIN_SECURITY.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE',
      invalid_type_error: 'SUPERADMIN_SECURITY.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE',
    }),
    progressiveDelay: z.boolean().default(true),
    ipAutoQuarantine: z.boolean().default(true),
    captchaTrigger: z.boolean().default(true),
    singleConcurrentSession: z.boolean().default(true),
    inviteExpiryHours: z.union([z.literal(24), z.literal(48), z.literal(72)]).default(24),
    resetTokenExpiryMins: z.number().int().min(5).max(60).default(15),
    suspiciousTravelAlert: z.boolean().default(true),
  },
  {
    required_error: 'SUPERADMIN_SECURITY.VALIDATION.PROVIDE_VALID_FORM_DATA',
    invalid_type_error: 'SUPERADMIN_SECURITY.VALIDATION.PROVIDE_VALID_FORM_DATA',
  },
);

export const LoginSecurityPolicyResponseSchema = SUPERADMIN_SECURITY_LOGIN_SCHEMA.extend({
  updatedAt: z.string().optional(),
});

export const LockedAccountRecordSchema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  role: z.string().default('ADMIN'),
  failedCount: z.coerce.number().int().min(0),
  lockedAt: z.string().default(''),
  ip: z.string().default('0.0.0.0'),
  reason: z.string().default(''),
  recoverySentAt: z.string().optional(),
});

export const LockedAccountsPaginationMetaSchema = z.object({
  total: z.coerce.number().int().min(0),
  page: z.coerce.number().int().min(1),
  limit: z.coerce.number().int().min(1),
  totalPages: z.coerce.number().int().min(1),
  hasNextPage: z.boolean(),
  hasPrevPage: z.boolean(),
});

export const LockedAccountsListResponseSchema = z.object({
  total: z.coerce.number().int().min(0).optional(),
  items: z.array(LockedAccountRecordSchema),
  meta: LockedAccountsPaginationMetaSchema.optional(),
});

export const UnlockAccountResponseSchema = z.object({
  unlocked: z.boolean(),
  id: z.string(),
});

export const RecoveryLinkResponseSchema = z.object({
  sent: z.boolean(),
  id: z.string(),
  recoverySentAt: z.string(),
});
