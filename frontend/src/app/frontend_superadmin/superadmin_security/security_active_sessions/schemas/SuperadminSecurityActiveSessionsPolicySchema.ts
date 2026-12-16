// FLOW: Feature form/API boundary -> superadmin_security/security_active_sessions/schemas/SuperadminSecurityActiveSessionsPolicySchema.ts -> parsed/validated input -> typed feature action.
/** Responsibility: Superadmin Security Policy Schema; defines runtime validation for the named module contract. */
import { z } from 'zod';

export const SUPERADMIN_SECURITY_LOGIN_SCHEMA = z.object({
  maxFailed: z.number({ required_error: "SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER", invalid_type_error: "SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER" }).int("SUPERADMIN_SECURITY.VALIDATION.ENTER_A_WHOLE_NUMBER").min(1, "SUPERADMIN_SECURITY.VALIDATION.AT_LEAST_ONE_FAILED_ATTEMPT").max(20, "SUPERADMIN_SECURITY.VALIDATION.FAILED_ATTEMPTS_CANNOT_EXCEED_20"),
  lockDuration: z.number({ required_error: "SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER", invalid_type_error: "SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER" }).int("SUPERADMIN_SECURITY.VALIDATION.ENTER_A_WHOLE_NUMBER").min(1, "SUPERADMIN_SECURITY.VALIDATION.LOCK_DURATION_MUST_BE_AT_LEAST_ONE_MINUTE").max(1440, "SUPERADMIN_SECURITY.VALIDATION.LOCK_DURATION_CANNOT_EXCEED_1440_MINUTES"),
  sessionTimeout: z.number({ required_error: "SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER", invalid_type_error: "SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER" }).int("SUPERADMIN_SECURITY.VALIDATION.ENTER_A_WHOLE_NUMBER").min(1, "SUPERADMIN_SECURITY.VALIDATION.SESSION_TIMEOUT_MUST_BE_AT_LEAST_ONE_MINUTE").max(10080, "SUPERADMIN_SECURITY.VALIDATION.SESSION_TIMEOUT_CANNOT_EXCEED_10080_MINUTES"),
  forceLogout: z.boolean({ required_error: "SUPERADMIN_SECURITY.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE", invalid_type_error: "SUPERADMIN_SECURITY.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE" }),
}, { required_error: "SUPERADMIN_SECURITY.VALIDATION.PROVIDE_VALID_FORM_DATA", invalid_type_error: "SUPERADMIN_SECURITY.VALIDATION.PROVIDE_VALID_FORM_DATA" });

export const SUPERADMIN_SECURITY_PASSWORD_SCHEMA = z.object({
  upper: z.boolean({ required_error: "SUPERADMIN_SECURITY.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE", invalid_type_error: "SUPERADMIN_SECURITY.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE" }),
  symbol: z.boolean({ required_error: "SUPERADMIN_SECURITY.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE", invalid_type_error: "SUPERADMIN_SECURITY.VALIDATION.CHOOSE_A_VALID_BOOLEAN_VALUE" }),
  length: z.number({ required_error: "SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER", invalid_type_error: "SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER" }).int("SUPERADMIN_SECURITY.VALIDATION.ENTER_A_WHOLE_NUMBER").min(8, "SUPERADMIN_SECURITY.VALIDATION.PASSWORD_LENGTH_MUST_BE_AT_LEAST_8_CHARACTERS").max(128, "SUPERADMIN_SECURITY.VALIDATION.PASSWORD_LENGTH_MUST_BE_128_CHARACTERS_OR_FEWER"),
  expiry: z.number({ required_error: "SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER", invalid_type_error: "SUPERADMIN_SECURITY.VALIDATION.ENTER_A_VALID_NUMBER" }).int("SUPERADMIN_SECURITY.VALIDATION.ENTER_A_WHOLE_NUMBER").min(1, "SUPERADMIN_SECURITY.VALIDATION.PASSWORD_EXPIRY_MUST_BE_AT_LEAST_ONE_DAY").max(365, "SUPERADMIN_SECURITY.VALIDATION.PASSWORD_EXPIRY_CANNOT_EXCEED_365_DAYS"),
}, { required_error: "SUPERADMIN_SECURITY.VALIDATION.PROVIDE_VALID_FORM_DATA", invalid_type_error: "SUPERADMIN_SECURITY.VALIDATION.PROVIDE_VALID_FORM_DATA" });

export const ActiveSessionRecordSchema = z.object({
  sessionId: z.string().min(1),
  actorId: z.string().default(''),
  ipAddress: z.string().default('0.0.0.0'),
  userAgent: z.string().default('Unknown Device'),
  status: z.enum(['ACTIVE', 'REVOKED']).default('ACTIVE'),
  createdAt: z.string().default(''),
  location: z.string().optional(),
  role: z.string().optional(),
  user: z.string().optional(),
});

export const ActiveSessionsPaginationMetaSchema = z.object({
  total: z.number().int().min(0),
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  totalPages: z.number().int().min(1),
  hasNextPage: z.boolean(),
  hasPrevPage: z.boolean(),
});

export const ActiveSessionsScopeCountsSchema = z.object({
  all: z.number().int().min(0),
  superadmin: z.number().int().min(0),
  libraryAdmin: z.number().int().min(0),
});

export const ActiveSessionsListPayloadSchema = z.object({
  total: z.number().int().min(0).optional(),
  items: z.array(ActiveSessionRecordSchema),
  meta: ActiveSessionsPaginationMetaSchema.optional(),
  scopeCounts: ActiveSessionsScopeCountsSchema.optional(),
});

export const ActiveSessionsRevokeAllPayloadSchema = z.object({
  revokedCount: z.number().int().min(0),
});

export type ActiveSessionRecordDto = z.infer<typeof ActiveSessionRecordSchema>;
export type ActiveSessionsPaginationMetaDto = z.infer<typeof ActiveSessionsPaginationMetaSchema>;
export type ActiveSessionsScopeCountsDto = z.infer<typeof ActiveSessionsScopeCountsSchema>;
export type ActiveSessionsListPayloadDto = z.infer<typeof ActiveSessionsListPayloadSchema>;
export type ActiveSessionsRevokeAllPayloadDto = z.infer<typeof ActiveSessionsRevokeAllPayloadSchema>;

