// FLOW: Feature form/API boundary -> superadmin_security/security_ip_firewall/schemas/SuperadminSecurityIpFirewallPolicySchema.ts -> parsed/validated input -> typed feature action.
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

export const IpFirewallRuleRecordSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((v) => String(v)),
  cidr: z.string().optional(),
  ip: z.string().optional(),
  action: z.enum(['ALLOW', 'BLOCK']).optional(),
  type: z.enum(['ALLOWED', 'BLOCKED']).optional(),
  reason: z.string().default(''),
  createdAt: z.string().optional(),
  date: z.string().optional(),
});

export const IpFirewallCreateRuleRequestSchema = z.object({
  cidr: z.string().trim().min(3, 'Enter a valid IPv4/IPv6 address or CIDR range').max(64),
  action: z.enum(['ALLOW', 'BLOCK']),
  reason: z.string().trim().min(3, 'Reason must be at least 3 characters').max(200),
});

export const IpFirewallPaginationMetaSchema = z.object({
  total: z.coerce.number().int().min(0),
  page: z.coerce.number().int().min(1),
  limit: z.coerce.number().int().min(1),
  totalPages: z.coerce.number().int().min(1),
  hasNextPage: z.boolean(),
  hasPrevPage: z.boolean(),
});

export const IpFirewallCountsSchema = z.object({
  total: z.coerce.number().int().min(0),
  blocked: z.coerce.number().int().min(0),
  allowed: z.coerce.number().int().min(0),
});

export const IpFirewallListPayloadSchema = z.object({
  total: z.coerce.number().int().min(0).optional(),
  items: z.array(IpFirewallRuleRecordSchema),
  meta: IpFirewallPaginationMetaSchema.optional(),
  counts: IpFirewallCountsSchema.optional(),
});

export const IpFirewallDeletePayloadSchema = z.object({
  deleted: z.boolean(),
  id: z.union([z.string(), z.number()]).transform((v) => String(v)),
});

export type IpFirewallRuleRecordDto = z.infer<typeof IpFirewallRuleRecordSchema>;
export type IpFirewallCreateRuleRequestDto = z.infer<typeof IpFirewallCreateRuleRequestSchema>;
export type IpFirewallPaginationMetaDto = z.infer<typeof IpFirewallPaginationMetaSchema>;
export type IpFirewallCountsDto = z.infer<typeof IpFirewallCountsSchema>;
export type IpFirewallListPayloadDto = z.infer<typeof IpFirewallListPayloadSchema>;
export type IpFirewallDeletePayloadDto = z.infer<typeof IpFirewallDeletePayloadSchema>;

