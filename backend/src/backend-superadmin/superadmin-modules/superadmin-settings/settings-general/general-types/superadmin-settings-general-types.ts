// RESPONSIBILITY: Shared domain types and repository port interfaces for settings-general.
// FLOW: constants/dto/mappers/service/repository -> superadmin-settings-general-types.ts

export type GeneralCurrency = 'INR (₹)' | 'USD ($)' | 'AED (د.إ)' | 'EUR (€)' | 'GBP (£)';
export type GeneralTimezone = 'Asia/Kolkata' | 'UTC' | 'America/New_York' | 'Europe/London' | 'Asia/Dubai';
export type GeneralLanguage = 'en' | 'hi' | 'fr' | 'es' | 'de' | 'ar' | 'nl';

export interface SuperadminSettingsGeneralRecord {
  readonly generalConfig: {
    readonly platformName: string;
    readonly platformLogoUrl: string;
    readonly faviconUrl: string;
    readonly supportEmail: string;
    readonly supportPhone: string;
    readonly currency: GeneralCurrency;
    readonly timezone: GeneralTimezone;
    readonly defaultLanguage: GeneralLanguage;
  };
  readonly branchDefaults: Record<string, unknown>;
  readonly securityPolicy: Record<string, unknown>;
  readonly uploadRestrictions: Record<string, unknown>;
  readonly maintenance: Record<string, unknown>;
  readonly dataRetention: Record<string, unknown>;
  readonly subscriptionGrace: Record<string, unknown>;
  readonly apiConfig: Record<string, unknown>;
  readonly gstTaxConfig?: Record<string, unknown>;
  readonly updatedAt: string;
}

export type SuperadminSettingsGeneralState = SuperadminSettingsGeneralRecord;

export interface GeneralSettingsAuditMeta {
  readonly actorId: string;
  readonly roleId?: string;
  readonly requestId?: string;
  readonly ipAddress?: string;
}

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
