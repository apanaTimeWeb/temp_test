// RESPONSIBILITY: Validated DTO schemas for login security policy and locked accounts pagination (Rule 3, Rule 17, Rule 94).
// FLOW: SuperadminSecurityLoginSecurityService -> superadmin-security-login-security.dto.ts

import { z } from 'zod';

import { SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-constants/superadmin-security-login-security-constants.js';

export const SuperadminSecurityLoginPolicySchema = z
  .object({
    maxFailed: z.coerce.number().int().min(1).max(20),
    lockDuration: z.coerce.number().int().min(1).max(1440),
    sessionTimeout: z.coerce.number().int().min(1).max(10080),
    forceLogout: z.boolean(),
    progressiveDelay: z.boolean().default(true),
    ipAutoQuarantine: z.boolean().default(true),
    captchaTrigger: z.boolean().default(true),
    singleConcurrentSession: z.boolean().default(true),
    inviteExpiryHours: z.coerce
      .number()
      .int()
      .pipe(z.union([z.literal(24), z.literal(48), z.literal(72)]))
      .default(24),
    resetTokenExpiryMins: z.coerce.number().int().min(5).max(60).default(15),
    suspiciousTravelAlert: z.boolean().default(true),
  })
  .strict();

export const LockedAccountsQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS.MAX_PAGE)
    .default(SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS.MAX_LIMIT)
    .default(SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS.DEFAULT_LIMIT),
}).strict();

export type UpdateLoginSecurityPolicyDto = z.infer<typeof SuperadminSecurityLoginPolicySchema>;
export type LockedAccountsQueryDto = z.infer<typeof LockedAccountsQuerySchema>;
