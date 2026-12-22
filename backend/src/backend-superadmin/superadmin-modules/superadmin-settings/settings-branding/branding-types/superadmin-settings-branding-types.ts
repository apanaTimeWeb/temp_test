// RESPONSIBILITY: Shared domain types and repository port interfaces for settings-branding.
// FLOW: constants/dto/mappers/service/repository -> superadmin-settings-branding-types.ts

export interface SuperadminSettingsBrandingRecord {
  readonly libraryName: string;
  readonly tagline: string;
  readonly primaryColor: string;
  readonly accentColor: string;
  readonly logoUrl?: string | null;
  readonly logoFileName?: string | null;
  readonly updatedAt: string;
}

export type SuperadminSettingsBrandingState = SuperadminSettingsBrandingRecord;

export interface BrandingAuditMeta {
  readonly actorId: string;
  readonly roleId?: string;
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface BrandingActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface BrandingRepositoryPort {
  hasLiveDatabase(): boolean;
  getBrandingAsync(): Promise<SuperadminSettingsBrandingRecord | null>;
  saveBrandingAsync(
    state: SuperadminSettingsBrandingRecord,
    auditMeta?: BrandingAuditMeta,
  ): Promise<SuperadminSettingsBrandingRecord>;
}
