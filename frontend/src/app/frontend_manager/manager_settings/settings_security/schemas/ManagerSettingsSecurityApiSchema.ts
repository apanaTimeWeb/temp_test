import { z } from 'zod';

export const ManagerSecurityProfileApiSchema = z.object({
  name: z.string().optional().default('Manager'),
  role: z.string().optional().default('Library Branch Manager'),
  email: z.string().optional().default(''),
  phone: z.string().optional().default(''),
  branchName: z.string().optional().default(''),
  branchCode: z.string().optional().default(''),
  accountCreated: z.string().optional().default('—'),
  lastPasswordChanged: z.string().optional().default('—'),
});

export const ManagerSecurityPolicyApiSchema = z.object({
  mfaRequired: z.boolean(),
  sessionTimeoutMinutes: z.number().int().min(5).max(1440),
  maxFailedAttempts: z.number().int().min(1).optional().default(5),
  ipAllowlist: z.array(z.string()).optional().default([]),
});

export const ManagerSecurityTwoFactorApiSchema = z.object({
  enabled: z.boolean(),
  pendingSetup: z.boolean().optional(),
  secretKey: z.string().optional().default(''),
  qrPayload: z.string().optional().default(''),
  backupCodesRemaining: z.number().int().min(0).optional().default(0),
  lastVerified: z.string().optional(),
});

export const ManagerSecurityActiveSessionApiSchema = z.object({
  id: z.string().min(1),
  device: z.string().optional().default('Unknown Device'),
  browser: z.string().optional().default('Web Browser'),
  os: z.string().optional().default('—'),
  ip: z.string().optional().default('—'),
  location: z.string().optional().default('—'),
  lastActive: z.string().optional().default('—'),
  isCurrent: z.boolean().optional().default(false),
  deviceType: z.enum(['desktop', 'mobile', 'tablet']).optional().default('desktop'),
});

export const ManagerSecurityLoginHistoryApiSchema = z.object({
  id: z.string().min(1),
  timestamp: z.string().optional().default('—'),
  ip: z.string().optional().default('—'),
  device: z.string().optional().default('Unknown Device'),
  browser: z.string().optional().default('Unknown Browser'),
  location: z.string().optional().default('—'),
  status: z.enum(['success', 'failed']).optional().default('failed'),
  failureReason: z.string().optional(),
});

export const ManagerSecurityAlertApiSchema = z.object({
  id: z.string(),
  branchId: z.string().optional(),
  severity: z.string().optional(),
  entityType: z.string().optional(),
  actionTitle: z.string().optional(),
  targetEntity: z.string().nullable().optional(),
  managerName: z.string().nullable().optional(),
  ipAddress: z.string().nullable().optional(),
  createdAt: z.string().optional(),
}).strict();

export const ManagerPasswordPolicyRuleApiSchema = z.object({
  minLength: z.number().int().min(8).max(128),
  requireUpper: z.boolean(),
  requireLower: z.boolean(),
  requireNumbers: z.boolean(),
  requireSymbol: z.boolean(),
  expiryDays: z.number().int().min(0),
});

export const ManagerSettingsSecuritySettingsSchema = z.object({
  policy: ManagerSecurityPolicyApiSchema.optional(),
  passwordPolicy: ManagerPasswordPolicyRuleApiSchema.optional(),
  recentAlerts: z.array(ManagerSecurityAlertApiSchema).optional(),
  profile: ManagerSecurityProfileApiSchema.optional(),
  mfaRequired: z.boolean().optional(),
  twoFactor: ManagerSecurityTwoFactorApiSchema.optional(),
  activeSessions: z.array(ManagerSecurityActiveSessionApiSchema).optional(),
  activeSessionsTotal: z.number().int().min(0).optional(),
  loginHistory: z.array(ManagerSecurityLoginHistoryApiSchema).optional(),
  loginHistoryTotal: z.number().int().min(0).optional(),
});

export const ManagerSettingsSecurityMfaSetupResponseSchema = z.object({
  secretKey: z.string().min(1),
  qrPayload: z.string().min(1),
});

export const ManagerSettingsSecurityMfaToggleResponseSchema = z.object({
  enabled: z.boolean(),
  backupCodes: z.array(z.string()).optional(),
});

export const ManagerSettingsSecurityPasswordChangeResponseSchema = z.object({
  updated: z.boolean(),
  mustChangePassword: z.boolean(),
  revokedSessionsCount: z.number().int().min(0).optional(),
});

export const ManagerSettingsSecurityRevokeSessionResponseSchema = z.object({
  revokedSessionId: z.string().min(1),
});

export const ManagerSettingsSecurityRevokeOthersResponseSchema = z.object({
  revokedCount: z.number().int().min(0),
});

export type ManagerSettingsSecurityPayload = z.infer<typeof ManagerSettingsSecuritySettingsSchema>;
