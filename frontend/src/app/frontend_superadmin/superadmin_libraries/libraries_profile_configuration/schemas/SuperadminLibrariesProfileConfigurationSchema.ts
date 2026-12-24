// FLOW: Feature form/API boundary -> superadmin_libraries/libraries_profile_configuration/schemas/SuperadminLibrariesProfileConfigurationSchema.ts -> parsed/validated input -> typed feature action.
/** Responsibility: Superadmin System Profile Schema; defines runtime validation for the named module contract. */
import { z } from 'zod';

export const SuperadminLibrariesProfileConfigurationSchema = z.object({
  fullName: z.string({ required_error: "SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE", invalid_type_error: "SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE" }).trim().min(2, "SUPERADMIN_SYSTEM.VALIDATION.NAME_MUST_CONTAIN_AT_LEAST_2_CHARACTERS").max(120, "SUPERADMIN_SYSTEM.VALIDATION.NAME_MUST_BE_120_CHARACTERS_OR_FEWER"),
  email: z.string({ required_error: "SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE", invalid_type_error: "SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE" }).trim().email("SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_EMAIL_ADDRESS").max(254, "SUPERADMIN_SYSTEM.VALIDATION.EMAIL_MUST_BE_254_CHARACTERS_OR_FEWER"),
  phone: z.string({ invalid_type_error: "SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_TEXT_VALUE" }).trim().refine(
    (value) => value === '' || (/^\+?[0-9() -]{7,24}$/.test(value) && /[0-9]/.test(value)),
    "SUPERADMIN_SYSTEM.VALIDATION.ENTER_A_VALID_PHONE_NUMBER_USING_DIGITS_AND_COMMON_SEPARATORS",
  ).optional().default(''),
}, { required_error: "SUPERADMIN_SYSTEM.VALIDATION.PROVIDE_VALID_FORM_DATA", invalid_type_error: "SUPERADMIN_SYSTEM.VALIDATION.PROVIDE_VALID_FORM_DATA" });

/**
 * Defines the public SuperadminSystemProfileFormValues contract for libraries profile configuration. Optionality and nullability follow the declared fields; no additional backend guarantees are implied.
 */
export type SuperadminSystemProfileFormValues = z.infer<typeof SuperadminLibrariesProfileConfigurationSchema>;

export const LibraryProfileSessionSummarySchema = z.object({
  id: z.string(),
  device: z.string(),
  browser: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  ipAddress: z.string().nullable().optional(),
  lastSeenAt: z.string(),
  status: z.string(),
  isCurrent: z.boolean().optional(),
});

export const LibraryProfileRecordSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.string(),
  phone: z.string().nullable().optional().transform((v) => v ?? ''),
  revision: z.number(),
  role: z.string().optional(),
  status: z.string().optional(),
  hasAvatar: z.boolean().optional(),
  mfaEnabled: z.boolean().optional(),
  mfaMethod: z.string().nullable().optional(),
  activeSessions: z.array(LibraryProfileSessionSummarySchema).optional(),
  activeSessionsTotal: z.number().optional(),
});

export type LibraryProfileSessionSummary = z.infer<typeof LibraryProfileSessionSummarySchema>;
export type LibraryProfileRecord = z.infer<typeof LibraryProfileRecordSchema>;

export const LibraryProfileApiResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: LibraryProfileRecordSchema.optional(),
  requestId: z.string().nullable().optional(),
  statusCode: z.number().optional(),
});

export const LibraryProfilePasswordResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  requestId: z.string().nullable().optional(),
  statusCode: z.number().optional(),
});

export const LibraryProfileAvatarResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z.object({
    hasAvatar: z.boolean(),
    mimeType: z.string().optional(),
    sizeBytes: z.number().optional(),
    revision: z.number().optional(),
  }).optional(),
  requestId: z.string().nullable().optional(),
  statusCode: z.number().optional(),
});
