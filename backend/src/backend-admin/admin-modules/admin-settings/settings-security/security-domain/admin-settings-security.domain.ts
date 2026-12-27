// RESPONSIBILITY: Pure domain models for admin security policy & fraud alerts (Rule 89).
// FLOW: AdminSettingsSecurityCommandController | AdminSettingsSecurityMapper | AdminSettingsSecurityQueryController | AdminSettingsSecurityReadRepository | +2 more -> admin-settings-security.domain.ts

export interface AdminSettingsSecurityPolicyDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly mfaRequired: boolean;
  readonly sessionTimeoutMinutes: number;
  readonly maxFailedAttempts: number;
  readonly ipAllowlist: string[];
  readonly updatedAt: string;
}

export interface AdminSettingsSecurityFraudAlertDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly severity: string;
  readonly entityType: string;
  readonly actionTitle: string;
  readonly targetEntity: string;
  readonly oldValue: string | null;
  readonly newValue: string | null;
  readonly managerName: string;
  readonly managerRole: string;
  readonly justificationNotes: string | null;
  readonly ipAddress: string | null;
  readonly createdAt: string;
}

export interface AdminSettingsSecuritySessionDomain {
  readonly id: string;
  readonly userId: string;
  readonly userName: string;
  readonly userEmail: string;
  readonly userRole: string;
  readonly device: string;
  readonly browser: string | null;
  readonly location: string | null;
  readonly ipAddress: string | null;
  readonly lastSeenAt: string;
  readonly startedAt: string | null;
  readonly current: boolean;
}

export interface AdminSettingsSecurityFailedLoginDomain {
  readonly id: string;
  readonly userId: string | null;
  readonly account: string;
  readonly ipAddress: string | null;
  readonly device: string | null;
  readonly browser: string | null;
  readonly location?: string | null;
  readonly failureReason: string | null;
  readonly occurredAt: string;
}

export interface AdminSettingsSecurityManagedUserDomain {
  readonly id: string;
  readonly displayName: string;
  readonly email: string;
  readonly role: string;
  readonly status: 'ACTIVE' | 'LOCKED';
  readonly lockedAt: string | null;
  readonly lockReason: string | null;
}

export type AdminSecurityEventCategory = 'password' | 'account' | '2fa' | 'session';
export type AdminSecurityEventTone = 'info' | 'danger' | 'success' | 'warning';

export interface AdminSettingsSecurityEventDomain {
  readonly id: string;
  readonly operation: string;
  readonly outcome: string;
  readonly category: AdminSecurityEventCategory;
  readonly tone: AdminSecurityEventTone;
  readonly actorName: string;
  readonly actorEmail: string | null;
  readonly resourceType: string | null;
  readonly resourceId: string | null;
  readonly reason: string | null;
  readonly ipAddress: string | null;
  readonly occurredAt: string;
}
