// RESPONSIBILITY: Zod input validation schema and inferred DTO type for security-password-policy.
// FLOW: controller/service -> superadmin-security-password-policy.dto.ts

import { z } from 'zod';

import { SUPERADMIN_SECURITY_PASSWORD_POLICY_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-constants/superadmin-security-password-policy-constants.js';

const { BOUNDS, ALLOWED_ALGORITHMS } = SUPERADMIN_SECURITY_PASSWORD_POLICY_CONSTANTS;

export const SuperadminSecurityPasswordPolicySchema = z
  .object({
    upper: z.boolean(),
    symbol: z.boolean(),
    length: z.coerce.number().int().min(BOUNDS.MIN_LENGTH).max(BOUNDS.MAX_LENGTH),
    expiry: z.coerce.number().int().min(BOUNDS.MIN_EXPIRY).max(BOUNDS.MAX_EXPIRY),
    requireNumbers: z.boolean().default(true),
    requireLowercase: z.boolean().default(true),
    preventHistoryCount: z.coerce
      .number()
      .int()
      .min(BOUNDS.MIN_HISTORY)
      .max(BOUNDS.MAX_HISTORY)
      .default(5),
    hashingAlgorithm: z.enum(ALLOWED_ALGORITHMS).default('Argon2id'),
  })
  .strict();

export type UpdatePasswordPolicyDto = z.infer<typeof SuperadminSecurityPasswordPolicySchema>;
