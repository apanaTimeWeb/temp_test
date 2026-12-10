// RESPONSIBILITY: Domain contracts for manager security policy and fraud/audit alerts.
// FLOW: ManagerSettingsSecurityCommandController | ManagerSettingsSecurityQueryController | ManagerSettingsSecurityRepository | ManagerSettingsSecurityService -> manager-settings-security.domain.ts

export interface ManagerSecurityPolicyDomain {
  mfaRequired: boolean;
  sessionTimeoutMinutes: number;
  maxFailedAttempts: number;
  ipAllowlist: string[];
}

export interface ManagerSecurityAlertDomain {
  id: string;
  branchId: string;
  severity: string;
  entityType: string;
  actionTitle: string;
  targetEntity: string | null;
  managerName: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface ManagerSettingsSecurityOverviewDomain {
  policy: ManagerSecurityPolicyDomain;
  recentAlerts: ManagerSecurityAlertDomain[];
}
