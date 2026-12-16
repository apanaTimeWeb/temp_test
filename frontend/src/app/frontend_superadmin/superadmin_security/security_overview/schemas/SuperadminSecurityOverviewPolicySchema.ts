// FLOW: Feature form/API boundary -> superadmin_security/security_overview/schemas/SuperadminSecurityOverviewPolicySchema.ts -> parsed/validated input -> typed feature action.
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

export const SecurityOverviewThreatEventSchema = z.object({
  id: z.string(),
  timestamp: z.string().default(''),
  event: z.string().default('Security Threat'),
  originIp: z.string().default('0.0.0.0'),
  location: z.string().default('Unknown'),
  targetUser: z.string().default('Platform'),
  severity: z.enum(['Critical', 'High', 'Medium', 'Low']).default('Medium'),
  actionTaken: z.string().default('Logged'),
  status: z.enum(['Blocked', 'Mitigated', 'Monitoring']).default('Monitoring'),
});

export const SecurityOverviewPostureSchema = z.object({
  securityScore: z.coerce.number().min(0).max(100).default(0),
  activeSessionsCount: z.coerce.number().int().min(0).default(0),
  blockedIpsCount: z.coerce.number().int().min(0).default(0),
  activeThreatsCount: z.coerce.number().int().min(0).default(0),
  failedLoginsCount: z.coerce.number().int().min(0).default(0),
  threatEvents: z.array(SecurityOverviewThreatEventSchema).default([]),
  mfaEnforcedRoles: z.array(z.string()).default([]),
  generatedAt: z.string().optional(),
});

