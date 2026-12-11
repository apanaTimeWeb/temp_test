// RESPONSIBILITY: Application service for settings-general (settings general): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminSettingsGeneralCommandController | SuperadminSettingsGeneralQueryController -> SuperadminSettingsGeneralService -> domain rules only

import { BadRequestException, Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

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

export const SuperadminSettingsGeneralFullSchema = z.object({
  generalConfig: SuperadminSettingsGeneralConfigSchema,
  branchDefaults: z.record(z.string(), z.unknown()).optional(),
  securityPolicy: z.record(z.string(), z.unknown()).optional(),
  uploadRestrictions: z.record(z.string(), z.unknown()).optional(),
  maintenance: z.record(z.string(), z.unknown()).optional(),
  dataRetention: z.record(z.string(), z.unknown()).optional(),
  subscriptionGrace: z.record(z.string(), z.unknown()).optional(),
  apiConfig: z.record(z.string(), z.unknown()).optional(),
});

export type SuperadminSettingsGeneralState = {
  readonly generalConfig: z.infer<typeof SuperadminSettingsGeneralConfigSchema>;
  readonly branchDefaults: Record<string, unknown>;
  readonly securityPolicy: Record<string, unknown>;
  readonly uploadRestrictions: Record<string, unknown>;
  readonly maintenance: Record<string, unknown>;
  readonly dataRetention: Record<string, unknown>;
  readonly subscriptionGrace: Record<string, unknown>;
  readonly apiConfig: Record<string, unknown>;
  readonly updatedAt: string;
};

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
    whitelistedIps: '103.24.120.0/24, 182.74.88.10/32',
    emergencyBypassKey: 'SYS-OVERRIDE-SECRET-2026',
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
};

/**
 * superadmin-settings-general.service implementation.
 */
@Injectable()
export class SuperadminSettingsGeneralService {
  private state: SuperadminSettingsGeneralState = {
    ...DEFAULT_FULL_STATE,
    updatedAt: '2026-06-01T00:00:00.000Z',
  };

  /**
   * @description Executes getGeneral operation.
   * @returns Operation result.
   */
  getGeneral(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.settings.general.view', 'SETTINGS.GENERAL.FORBIDDEN');
    return this.state;
  }

  /**
   * @description Executes updateGeneral operation.
   * @returns Operation result.
   */
  updateGeneral(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.settings.general.update', 'SETTINGS.GENERAL.FORBIDDEN');
    const nested = SuperadminSettingsGeneralFullSchema.safeParse(rawInput);
    if (nested.success) {
      this.state = {
        generalConfig: nested.data.generalConfig,
        branchDefaults: nested.data.branchDefaults ?? this.state.branchDefaults,
        securityPolicy: nested.data.securityPolicy ?? this.state.securityPolicy,
        uploadRestrictions: nested.data.uploadRestrictions ?? this.state.uploadRestrictions,
        maintenance: nested.data.maintenance ?? this.state.maintenance,
        dataRetention: nested.data.dataRetention ?? this.state.dataRetention,
        subscriptionGrace: nested.data.subscriptionGrace ?? this.state.subscriptionGrace,
        apiConfig: nested.data.apiConfig ?? this.state.apiConfig,
        updatedAt: new Date().toISOString(),
      };
      return this.state;
    }

    const flat = SuperadminSettingsGeneralConfigSchema.safeParse(rawInput);
    if (!flat.success) throw new BadRequestException(flat.error.message);
    this.state = {
      ...this.state,
      generalConfig: flat.data,
      updatedAt: new Date().toISOString(),
    };
    return this.state;
  }

  /**
   * @description Executes resetGeneral operation.
   * @returns Operation result.
   */
  resetGeneral(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.settings.general.update', 'SETTINGS.GENERAL.FORBIDDEN');
    this.state = {
      ...DEFAULT_FULL_STATE,
      updatedAt: new Date().toISOString(),
    };
    return this.state;
  }
}
