// RESPONSIBILITY: Pure domain model for admin profile settings (zero ORM imports, Rule 89).
// FLOW: AdminSettingsProfileMapper | AdminSettingsProfileReadRepository | AdminSettingsProfileWriteRepository -> admin-settings-profile.domain.ts

export interface AdminSettingsProfileSignedInAccountDomain {
  readonly id: string;
  readonly displayName: string | null;
  readonly email: string | null;
  readonly username: string | null;
  readonly role: string | null;
}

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
  readonly signedInAccount?: AdminSettingsProfileSignedInAccountDomain | null;
}

export interface AdminSettingsProfileSessionDomain {
  readonly id: string;
  readonly device: string;
  readonly browser: string | null;
  readonly location: string | null;
  readonly ipAddress: string | null;
  readonly lastSeenAt: string;
  readonly startedAt: string | null;
  readonly current: boolean;
}

export interface AdminSettingsProfileLoginHistoryDomain {
  readonly id: string;
  readonly occurredAt: string;
  readonly ipAddress: string | null;
  readonly device: string | null;
  readonly browser: string | null;
  readonly location?: string | null;
  readonly status: 'SUCCESS' | 'FAILED';
  readonly failureReason: string | null;
}

export interface AdminSettingsProfileQuotaDomain {
  readonly used: number;
  readonly total: number;
  readonly limit?: number | null;
  readonly isUnlimited?: boolean;
  readonly isExceeded?: boolean;
  readonly overBy?: number;
}

export interface AdminSettingsProfileStorageQuotaDomain {
  readonly used: number | null;
  readonly total: number;
  readonly limit?: number | null;
  readonly isUnlimited?: boolean;
  readonly isExceeded?: boolean;
  readonly overBy?: number;
  readonly isTracked: boolean;
}

export interface AdminSettingsProfileSubscriptionDomain {
  readonly planName: string;
  readonly provider: string;
  readonly billingCycle: string;
  readonly status: string;
  readonly subscriptionExpired?: boolean;
  readonly hasSubscription?: boolean;
  readonly currency: string;
  readonly recurringAmountMinor: string | null;
  readonly startsAt: string | null;
  readonly expiresAt: string | null;
  readonly daysRemaining: number;
  readonly autoRenewal: boolean;
  readonly licenseKey: string | null;
  readonly supportLevel: string;
  readonly features: string[];
  readonly quotas: {
    readonly branches: AdminSettingsProfileQuotaDomain;
    readonly members?: AdminSettingsProfileQuotaDomain;
    readonly seats: AdminSettingsProfileQuotaDomain;
    readonly lockers?: AdminSettingsProfileQuotaDomain;
    readonly messages: AdminSettingsProfileQuotaDomain;
    readonly staff: AdminSettingsProfileQuotaDomain;
    readonly admins?: AdminSettingsProfileQuotaDomain;
    readonly storageBytes?: AdminSettingsProfileStorageQuotaDomain;
  };
}
