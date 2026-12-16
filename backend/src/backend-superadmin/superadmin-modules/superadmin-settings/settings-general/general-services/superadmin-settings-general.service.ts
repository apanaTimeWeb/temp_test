// RESPONSIBILITY: Application service for settings-general: validates all 9 domain settings sections and delegates atomic PostgreSQL persistence to SettingsGeneralRepositoryPort.
// FLOW: Query/Command Controllers -> SuperadminSettingsGeneralService -> SettingsGeneralRepositoryPort -> PostgreSQL

import { Injectable } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSettingsGeneralNotFoundException,
  SuperadminSettingsGeneralValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-exceptions/superadmin-settings-general-exceptions.js';
import type {
  GeneralSettingsAuditMeta,
  SuperadminSettingsGeneralRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-repositories/superadmin-settings-general-read.repository.js';

export type SuperadminSettingsGeneralState = SuperadminSettingsGeneralRecord;

export interface SettingsGeneralActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface SettingsGeneralRepositoryPort {
  hasLiveDatabase(): boolean;
  getGeneralAsync(): Promise<SuperadminSettingsGeneralRecord | null>;
  saveGeneralAsync(
    state: SuperadminSettingsGeneralRecord,
    operation?: string,
    auditMeta?: GeneralSettingsAuditMeta,
  ): Promise<SuperadminSettingsGeneralRecord>;
}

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
  minPasswordLength: z.coerce.number().int().min(8).max(32).default(10),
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

const DEFAULT_FULL_STATE: Omit<SuperadminSettingsGeneralState, 'updatedAt'> = {
  generalConfig: {
    platformName: 'LibraryOS SaaS',
    platformLogoUrl: '',
    faviconUrl: '',
    supportEmail: 'support@libraryos.in',
    supportPhone: '+91 98765 43210',
    currency: 'INR (₹)',
    timezone: 'Asia/Kolkata',
    defaultLanguage: 'en',
  },
  branchDefaults: {
    defaultMemberCapacity: 500,
    openingTime: '06:00',
    closingTime: '23:00',
    slotDurationMinutes: 120,
    checkInGraceMinutes: 15,
    autoApproveMembers: true,
    weekendSchedule: 'REGULAR',
  },
  securityPolicy: {
    minPasswordLength: 10,
    requireUppercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    passwordExpiryDays: 90,
    mfaEnforcement: 'SUPERADMIN_ONLY',
    sessionTimeoutMinutes: 30,
    maxFailedLogins: 5,
  },
  uploadRestrictions: {
    allowedExtensions: ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.xlsx'],
    maxFileSizeMb: 10,
    branchStorageQuotaGb: 25,
    virusScanningEnabled: true,
    autoCompressImages: true,
  },
  maintenance: {
    enabled: false,
    message: 'System maintenance is currently in progress. We will be back shortly.',
    estimatedDowntime: '30 Minutes',
    whitelistedIps: '',
    emergencyBypassKey: '',
  },
  dataRetention: {
    memberLogsRetentionDays: 90,
    auditLogsRetentionYears: 3,
    punchLogsRetentionDays: 180,
    autoBackupSchedule: 'DAILY',
    autoPurgeTrashDays: 14,
  },
  subscriptionGrace: {
    defaultTrialDays: 14,
    paymentGracePeriodDays: 7,
    reminderTriggerDaysBefore: 3,
    autoSuspendOverdue: true,
    readOnlyDuringGrace: true,
    proratePlanUpgrades: true,
  },
  apiConfig: {
    emailProvider: 'AWS SES',
    smsProvider: 'Twilio',
  },
  gstTaxConfig: {
    legalName: 'Smart Library Cloud Technologies India Pvt Ltd',
    tradeName: 'Smart Library SaaS',
    billingAddress: 'Tower B, Tech Innovation Hub, Outer Ring Road',
    city: 'New Delhi',
    state: 'Delhi',
    stateCode: '07',
    pinCode: '110001',
    gstin: '07AAACS9988D1Z2',
    sacCode: '998313',
    cgstRate: 9,
    sgstRate: 9,
    igstRate: 18,
    invoicePrefix: 'INV-2026-',
    taxCalculationMode: 'exclusive',
  },
};

@Injectable()
export class SuperadminSettingsGeneralService {
  constructor(private readonly repo: SettingsGeneralRepositoryPort) {}

  private toAuditMeta(actor: SettingsGeneralActorContext): GeneralSettingsAuditMeta {
    return {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId,
      ipAddress: actor.ipAddress,
    };
  }

  /**
   * @description Retrieves persisted general settings from PostgreSQL.
   */
  async getGeneral(actor: SettingsGeneralActorContext): Promise<SuperadminSettingsGeneralState> {
    assertSuperadminActor(actor, 'superadmin.settings.general.view', 'SETTINGS.GENERAL.FORBIDDEN');
    const state = await this.repo.getGeneralAsync();
    if (!state) {
      if (this.repo.hasLiveDatabase()) {
        return this.repo.saveGeneralAsync(
          {
            ...DEFAULT_FULL_STATE,
            updatedAt: new Date().toISOString(),
          },
          'INIT',
          this.toAuditMeta(actor),
        );
      }
      throw new SuperadminSettingsGeneralNotFoundException(
        'SETTINGS.GENERAL.NOT_FOUND',
        'No general settings have been configured yet.',
      );
    }
    return state;
  }

  /**
   * @description Validates and atomically persists general settings updates in PostgreSQL.
   */
  async updateGeneral(
    actor: SettingsGeneralActorContext,
    rawInput: unknown,
  ): Promise<SuperadminSettingsGeneralState> {
    assertSuperadminActor(actor, 'superadmin.settings.general.update', 'SETTINGS.GENERAL.FORBIDDEN');
    const current = (await this.repo.getGeneralAsync()) ?? {
      ...DEFAULT_FULL_STATE,
      updatedAt: new Date().toISOString(),
    };

    const nested = SuperadminSettingsGeneralFullSchema.safeParse(rawInput);
    if (nested.success) {
      const nextState: SuperadminSettingsGeneralState = {
        generalConfig: nested.data.generalConfig,
        branchDefaults: nested.data.branchDefaults ?? current.branchDefaults,
        securityPolicy: nested.data.securityPolicy ?? current.securityPolicy,
        uploadRestrictions: nested.data.uploadRestrictions ?? current.uploadRestrictions,
        maintenance: nested.data.maintenance ?? current.maintenance,
        dataRetention: nested.data.dataRetention ?? current.dataRetention,
        subscriptionGrace: nested.data.subscriptionGrace ?? current.subscriptionGrace,
        apiConfig: nested.data.apiConfig ?? current.apiConfig,
        gstTaxConfig: nested.data.gstTaxConfig ?? current.gstTaxConfig ?? DEFAULT_FULL_STATE.gstTaxConfig,
        updatedAt: new Date().toISOString(),
      };
      return this.repo.saveGeneralAsync(nextState, 'UPDATE', this.toAuditMeta(actor));
    }

    const flat = SuperadminSettingsGeneralConfigSchema.safeParse(rawInput);
    if (!flat.success) {
      const message =
        rawInput && typeof rawInput === 'object' && 'generalConfig' in rawInput
          ? (nested.error.issues[0]?.message ?? nested.error.message)
          : (flat.error.issues[0]?.message ?? flat.error.message);
      throw new SuperadminSettingsGeneralValidationException(
        'SETTINGS.GENERAL.VALIDATION_FAILED',
        message,
      );
    }

    const nextState: SuperadminSettingsGeneralState = {
      ...current,
      generalConfig: flat.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveGeneralAsync(nextState, 'UPDATE', this.toAuditMeta(actor));
  }

  /**
   * @description Resets general settings to baseline defaults atomically in PostgreSQL.
   */
  async resetGeneral(actor: SettingsGeneralActorContext): Promise<SuperadminSettingsGeneralState> {
    assertSuperadminActor(actor, 'superadmin.settings.general.update', 'SETTINGS.GENERAL.FORBIDDEN');
    const resetState: SuperadminSettingsGeneralState = {
      ...DEFAULT_FULL_STATE,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveGeneralAsync(resetState, 'RESET', this.toAuditMeta(actor));
  }
}
