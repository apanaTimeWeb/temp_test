// RESPONSIBILITY: Isolated types for admin settings profile.
// FLOW: AdminSettingsProfileWriteRepository -> admin-settings-profile.types.ts

export interface UpsertProfileSettingInput {
  readonly libraryId: string;
  readonly libraryName: string;
  readonly contactEmail: string;
  readonly contactPhone: string;
  readonly businessTimezone: string;
  readonly currencyCode: string;
  readonly initials?: string | null;
  readonly logoUrl?: string | null;
  readonly bio?: string | null;
}
