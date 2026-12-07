// RESPONSIBILITY: Pure domain model for admin profile settings (zero ORM imports, Rule 89).
// FLOW: Mapper -> Domain -> Service
export interface AdminSettingsProfileDomain {
  readonly id: string;
  readonly gymId: string;
  readonly libraryName: string;
  readonly ownerName: string;
  readonly initials: string | null;
  readonly email: string;
  readonly phone: string;
  readonly address: string | null;
  readonly bio: string | null;
  readonly licenseKey: string | null;
  readonly saasSubscriptionStatus: string | null;
  readonly saasPlanId: string | null;
  readonly saasSubscriptionId: string | null;
  readonly platformConfigDefaultId: string | null;
  readonly updatedAt: string;
}
