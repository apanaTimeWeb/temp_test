// RESPONSIBILITY: Application service for settings-general: orchestrates SuperadminSettingsGeneralReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSettingsGeneralCommandController | SuperadminSettingsGeneralQueryController -> SuperadminSettingsGeneralService -> SuperadminSettingsGeneralReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSettingsGeneralNotFoundException,
  SuperadminSettingsGeneralValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-exceptions/superadmin-settings-general-exceptions.js';
import {
  SuperadminSettingsGeneralReadRepository,
  type SuperadminSettingsGeneralRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-repositories/superadmin-settings-general-read.repository.js';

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
  gstTaxConfig: z.record(z.string(), z.unknown()).optional(),
});

export type SuperadminSettingsGeneralState = SuperadminSettingsGeneralRecord;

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

/**
 * superadmin-settings-general.service implementation.
 */
@Injectable()
export class SuperadminSettingsGeneralService {
  private readonly repo: SuperadminSettingsGeneralReadRepository;

  constructor(@Optional() repository?: SuperadminSettingsGeneralReadRepository) {
    this.repo = repository ?? new SuperadminSettingsGeneralReadRepository();
  }

  /**
   * @description Seeds general settings strictly for offline unit test harnesses.
   */
  seed(state: SuperadminSettingsGeneralState | null): void {
    this.repo.seed(state);
  }

  /**
   * @description Retrieves persisted general settings from PostgreSQL.
   */
  async getGeneral(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.settings.general.view', 'SETTINGS.GENERAL.FORBIDDEN');
    const state = await this.repo.getGeneralAsync();
    if (!state) {
      if (this.repo.hasLiveDatabase()) {
        return this.repo.saveGeneralAsync({
          ...DEFAULT_FULL_STATE,
          updatedAt: new Date().toISOString(),
        });
      }
      throw new SuperadminSettingsGeneralNotFoundException(
        'SETTINGS.GENERAL.NOT_FOUND',
        'No general settings have been configured yet.',
      );
    }
    return state;
  }

  /**
   * @description Validates and persists general settings updates in PostgreSQL.
   */
  async updateGeneral(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawInput: unknown,
  ) {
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
      return this.repo.saveGeneralAsync(nextState);
    }

    const flat = SuperadminSettingsGeneralConfigSchema.safeParse(rawInput);
    if (!flat.success) {
      throw new SuperadminSettingsGeneralValidationException(
        'SETTINGS.GENERAL.VALIDATION_FAILED',
        flat.error.message,
      );
    }
    const nextState: SuperadminSettingsGeneralState = {
      ...current,
      generalConfig: flat.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveGeneralAsync(nextState);
  }

  /**
   * @description Resets general settings to baseline defaults in PostgreSQL.
   */
  async resetGeneral(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.settings.general.update', 'SETTINGS.GENERAL.FORBIDDEN');
    const resetState: SuperadminSettingsGeneralState = {
      ...DEFAULT_FULL_STATE,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveGeneralAsync(resetState);
  }
}
