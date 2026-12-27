// RESPONSIBILITY: Domain contracts for manager security policy, MFA, sessions, login history, and fraud alerts.
// FLOW: controllers | repositories | service -> manager-settings-security.domain.ts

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

export interface ManagerSecurityProfileDomain {
  name: string;
  role: string;
  email: string;
  phone: string;
  branchName: string;
  branchCode: string;
  accountCreated: string;
  lastPasswordChanged: string;
}

export interface ManagerSecurityTwoFactorDomain {
  enabled: boolean;
  pendingSetup?: boolean;
  secretKey: string;
  qrPayload: string;
  backupCodesRemaining: number;
  lastVerified?: string;
}

export interface ManagerSecurityActiveSessionDomain {
  id: string;
  device: string;
  browser: string;
  os: string;
  ip: string;
  location: string;
  lastActive: string;
  isCurrent: boolean;
  deviceType: 'desktop' | 'mobile' | 'tablet';
}

export interface ManagerSecurityLoginHistoryDomain {
  id: string;
  timestamp: string;
  ip: string;
  device: string;
  browser: string;
  location: string;
  status: 'success' | 'failed';
  failureReason?: string;
}

export interface ManagerPasswordPolicyRuleDomain {
  minLength: number;
  requireUpper: boolean;
  requireLower: boolean;
  requireNumbers: boolean;
  requireSymbol: boolean;
  expiryDays: number;
}

export interface ManagerSettingsSecurityOverviewDomain {
  policy: ManagerSecurityPolicyDomain;
  passwordPolicy?: ManagerPasswordPolicyRuleDomain;
  recentAlerts: ManagerSecurityAlertDomain[];
  profile?: ManagerSecurityProfileDomain;
  mfaRequired?: boolean;
  twoFactor?: ManagerSecurityTwoFactorDomain;
  activeSessions?: ManagerSecurityActiveSessionDomain[];
  activeSessionsTotal?: number;
  loginHistory?: ManagerSecurityLoginHistoryDomain[];
  loginHistoryTotal?: number;
}
