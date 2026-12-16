// FLOW: Feature form/API boundary -> superadmin_security/security_mfa/schemas/SuperadminSecurityMfaPolicySchema.ts -> parsed/validated input -> typed feature action.
/** Responsibility: Superadmin Security MFA Schema; defines runtime validation for the named module contract. */
import { z } from 'zod';

export const MfaMethodCodeSchema = z.enum(['TOTP', 'SMS_OTP', 'EMAIL_OTP', 'WEBAUTHN']);

export const MfaPolicyPayloadSchema = z.object({
  enabled: z.boolean().optional(),
  enforcedForSuperadmin: z.boolean(),
  enforcedForLibraryAdmin: z.boolean(),
  stepUpAuth: z.boolean().default(true),
  allowedMethods: z.array(MfaMethodCodeSchema).min(1),
  graceLogins: z.coerce.number().int().min(0).max(5).default(2),
});

export const MfaPolicyResponseSchema = MfaPolicyPayloadSchema.extend({
  updatedAt: z.string().optional(),
});

export const MfaRecoveryCodesResponseSchema = z.object({
  codes: z.array(z.string()),
  generatedAt: z.string().default(''),
});

export const MfaEnrollmentRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.string().min(1),
  role: z.enum(['SuperAdmin', 'Admin', 'BranchManager']),
  mfaEnabled: z.boolean(),
  method: z.string(),
  enrolledAt: z.string(),
  lastVerified: z.string(),
  status: z.enum(['Enforced', 'Active', 'Pending_Grace', 'Exempt']),
});

export const MfaEnrollmentsPaginationMetaSchema = z.object({
  total: z.coerce.number().int().min(0),
  page: z.coerce.number().int().min(1),
  limit: z.coerce.number().int().min(1),
  totalPages: z.coerce.number().int().min(1),
  hasNextPage: z.boolean(),
  hasPrevPage: z.boolean(),
});

export const MfaEnrollmentsListResponseSchema = z.object({
  total: z.coerce.number().int().min(0).optional(),
  items: z.array(MfaEnrollmentRecordSchema),
  meta: MfaEnrollmentsPaginationMetaSchema.optional(),
});

export const MfaTestAuthResponseSchema = z.object({
  challenged: z.boolean(),
  id: z.string(),
  lastVerified: z.string(),
  email: z.string(),
});
