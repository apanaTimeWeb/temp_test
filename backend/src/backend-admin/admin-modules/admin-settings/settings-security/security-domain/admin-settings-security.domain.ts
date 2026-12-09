// RESPONSIBILITY: Pure domain models for admin security policy & fraud alerts (Rule 89).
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
