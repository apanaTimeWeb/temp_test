// RESPONSIBILITY: Module constants and default baseline state for settings-general.
// FLOW: service/repository/controllers/dto -> superadmin-settings-general-constants.ts

import type { SuperadminSettingsGeneralState } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-types/superadmin-settings-general-types.js';

export const SUPERADMIN_SETTINGS_GENERAL_CONSTANTS = {
  MODULE_KEY: 'settings-general',
  DEFAULT_SETTINGS_KEY: 'default',
  BASE_PATHS: ['superadmin/settings/general', 'api/v1/superadmin/settings/general'] as const,
  PERMISSIONS: {
    VIEW: 'superadmin.settings.general.view',
    UPDATE: 'superadmin.settings.general.update',
  },
  ALLOWED_FORMATS: ['json', 'rag'] as const,
  UUID_REGEX: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;

export const DEFAULT_GENERAL_SETTINGS_STATE: Omit<SuperadminSettingsGeneralState, 'updatedAt'> = {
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
  apiConfig: { emailProvider: 'AWS SES', smsProvider: 'Twilio' },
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
