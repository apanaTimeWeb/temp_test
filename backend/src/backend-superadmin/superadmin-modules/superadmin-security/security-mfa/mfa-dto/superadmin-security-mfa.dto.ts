// RESPONSIBILITY: Zod input validation schemas and inferred DTO types for security-mfa.
// FLOW: controller/service -> superadmin-security-mfa.dto.ts

import { z } from 'zod';

import { SUPERADMIN_SECURITY_MFA_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-constants/superadmin-security-mfa-constants.js';

export const SuperadminSecurityMfaPolicySchema = z
  .object({
    enabled: z.boolean().optional(),
    enforcedForSuperadmin: z.boolean(),
    enforcedForLibraryAdmin: z.boolean(),
    stepUpAuth: z.boolean().default(true),
    allowedMethods: z.array(z.enum(SUPERADMIN_SECURITY_MFA_CONSTANTS.ALLOWED_METHODS)).min(1),
    graceLogins: z.coerce
      .number()
      .int()
      .min(SUPERADMIN_SECURITY_MFA_CONSTANTS.VALIDATION.MIN_GRACE_LOGINS)
      .max(SUPERADMIN_SECURITY_MFA_CONSTANTS.VALIDATION.MAX_GRACE_LOGINS),
  })
  .strict();

export const EnrollmentsQuerySchema = z
  .object({
    page: z.coerce
      .number()
      .int()
      .min(1)
      .max(SUPERADMIN_SECURITY_MFA_CONSTANTS.PAGINATION.MAX_PAGE)
      .default(SUPERADMIN_SECURITY_MFA_CONSTANTS.PAGINATION.DEFAULT_PAGE),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(SUPERADMIN_SECURITY_MFA_CONSTANTS.PAGINATION.MAX_LIMIT)
      .default(SUPERADMIN_SECURITY_MFA_CONSTANTS.PAGINATION.DEFAULT_LIMIT),
    role: z.enum(['All', 'SuperAdmin', 'Admin']).default('All'),
    search: z
      .string()
      .trim()
      .max(SUPERADMIN_SECURITY_MFA_CONSTANTS.VALIDATION.MAX_SEARCH_LENGTH)
      .optional(),
  })
  .strict();

export type UpdateMfaPolicyDto = z.infer<typeof SuperadminSecurityMfaPolicySchema>;
export type ListMfaEnrollmentsQueryDto = z.infer<typeof EnrollmentsQuerySchema>;
