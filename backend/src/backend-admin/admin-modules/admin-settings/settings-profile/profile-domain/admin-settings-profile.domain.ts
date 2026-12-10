// RESPONSIBILITY: Pure domain model for admin profile settings (zero ORM imports, Rule 89).
// FLOW: AdminSettingsProfileMapper | AdminSettingsProfileReadRepository | AdminSettingsProfileWriteRepository -> admin-settings-profile.domain.ts

export interface AdminSettingsProfileDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly libraryName: string;
  readonly initials: string | null;
  readonly contactEmail: string;
  readonly contactPhone: string;
  readonly businessTimezone: string;
  readonly currencyCode: string;
  readonly logoUrl: string | null;
  readonly bio: string | null;
  readonly licenseKey: string | null;
  readonly saasSubscriptionStatus: string | null;
  readonly saasPlanId: string | null;
  readonly saasSubscriptionId: string | null;
  readonly platformConfigDefaultId: string | null;
  readonly updatedAt: string;
}
