// RESPONSIBILITY: Zod input validation schemas for all 9 settings-general sections (Rule 75 <=150L).
// FLOW: controller/service -> superadmin-settings-general.dto.ts

import { z } from 'zod';

export const SuperadminSettingsGeneralConfigSchema = z
  .object({
    platformName: z.string().trim().min(1).max(80),
    platformLogoUrl: z.string().trim().max(500).default(''),
    faviconUrl: z.string().trim().max(500).default(''),
    supportEmail: z.string().trim().email().max(254),
    supportPhone: z.string().trim().max(30).default('+91 98765 43210'),
    currency: z.enum(['INR (₹)', 'USD ($)', 'AED (د.إ)', 'EUR (€)', 'GBP (£)']),
    timezone: z.enum(['Asia/Kolkata', 'UTC', 'America/New_York', 'Europe/London', 'Asia/Dubai']),
    defaultLanguage: z.enum(['en', 'hi', 'fr', 'es', 'de', 'ar', 'nl']).default('en'),
  })
  .strict();

const BranchDefaultsSchema = z.object({
  defaultMemberCapacity: z.coerce.number().int().min(10).max(50000).default(500),
  openingTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).default('06:00'),
  closingTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).default('23:00'),
  slotDurationMinutes: z.coerce.number().int().min(30).max(1440).default(120),
  checkInGraceMinutes: z.coerce.number().int().min(0).max(120).default(15),
  autoApproveMembers: z.boolean().default(true),
  weekendSchedule: z.enum(['REGULAR', 'HALF_DAY', 'CLOSED']).default('REGULAR'),
});

const SecurityPolicySchema = z.object({
  minPasswordLength: z.coerce.number().int().min(12).max(32).default(12),
  requireUppercase: z.boolean().default(true),
  requireNumbers: z.boolean().default(true),
  requireSpecialChars: z.boolean().default(true),
  passwordExpiryDays: z.coerce.number().int().min(0).max(365).default(90),
  mfaEnforcement: z.enum(['DISABLED', 'OPTIONAL', 'SUPERADMIN_ONLY', 'ALL_ADMINS']).default('SUPERADMIN_ONLY'),
  sessionTimeoutMinutes: z.coerce.number().int().min(5).max(480).default(30),
  maxFailedLogins: z.coerce.number().int().min(3).max(20).default(5),
});

const UploadRestrictionsSchema = z.object({
  allowedExtensions: z.array(z.string().trim().max(20)).max(30).default(['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.xlsx']),
  maxFileSizeMb: z.coerce.number().int().min(1).max(100).default(10),
  branchStorageQuotaGb: z.coerce.number().int().min(1).max(500).default(25),
  virusScanningEnabled: z.boolean().default(true),
  autoCompressImages: z.boolean().default(true),
});

const MaintenanceSchema = z
  .object({
    enabled: z.boolean().default(false),
    message: z.string().trim().max(500).default('System maintenance is currently in progress. We will be back shortly.'),
    estimatedDowntime: z.string().trim().max(100).default('30 Minutes'),
    whitelistedIps: z.string().trim().max(500).default(''),
    emergencyBypassKey: z.string().trim().max(100).default(''),
  })
  .superRefine((m, ctx) => {
    if (m.enabled && !m.message.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['message'], message: 'Maintenance message is required when maintenance mode is enabled.' });
    }
  });

const DataRetentionSchema = z.object({
  memberLogsRetentionDays: z.coerce.number().int().min(7).max(3650).default(90),
  auditLogsRetentionYears: z.coerce.number().int().min(1).max(10).default(3),
  punchLogsRetentionDays: z.coerce.number().int().min(30).max(1825).default(180),
  autoBackupSchedule: z.enum(['HOURLY', 'DAILY', 'WEEKLY']).default('DAILY'),
  autoPurgeTrashDays: z.coerce.number().int().min(1).max(90).default(14),
});

const SubscriptionGraceSchema = z.object({
  defaultTrialDays: z.coerce.number().int().min(0).max(90).default(14),
  paymentGracePeriodDays: z.coerce.number().int().min(0).max(60).default(7),
  reminderTriggerDaysBefore: z.coerce.number().int().min(1).max(30).default(3),
  autoSuspendOverdue: z.boolean().default(true),
  readOnlyDuringGrace: z.boolean().default(true),
  proratePlanUpgrades: z.boolean().default(true),
});

const ApiConfigSchema = z.object({
  emailProvider: z.enum(['AWS SES', 'SendGrid', 'SMTP Custom']).default('AWS SES'),
  smsProvider: z.enum(['Twilio', 'Fast2SMS', 'Msg91']).default('Twilio'),
});

const GstTaxConfigSchema = z.object({
  legalName: z.string().trim().min(1).max(120),
  tradeName: z.string().trim().min(1).max(120),
  billingAddress: z.string().trim().min(1).max(250),
  city: z.string().trim().max(100).default(''),
  state: z.string().trim().max(100).default('Delhi'),
  stateCode: z.string().trim().max(10).default('07'),
  pinCode: z.string().trim().regex(/^[0-9]{6}$/, 'PIN code must be 6 digits.'),
  gstin: z.string().trim().min(15).max(15),
  sacCode: z.string().trim().min(1).max(30),
  cgstRate: z.coerce.number().min(0).max(50).default(9),
  sgstRate: z.coerce.number().min(0).max(50).default(9),
  igstRate: z.coerce.number().min(0).max(50).default(18),
  invoicePrefix: z.string().trim().max(30).default('INV-2026-'),
  taxCalculationMode: z.enum(['exclusive', 'inclusive']).default('exclusive'),
});

export const SuperadminSettingsGeneralFullSchema = z.object({
  generalConfig: SuperadminSettingsGeneralConfigSchema,
  branchDefaults: BranchDefaultsSchema.optional(),
  securityPolicy: SecurityPolicySchema.optional(),
  uploadRestrictions: UploadRestrictionsSchema.optional(),
  maintenance: MaintenanceSchema.optional(),
  dataRetention: DataRetentionSchema.optional(),
  subscriptionGrace: SubscriptionGraceSchema.optional(),
  apiConfig: ApiConfigSchema.optional(),
  gstTaxConfig: GstTaxConfigSchema.optional(),
});
