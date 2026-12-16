import type { ReactNode } from 'react';

export const AdminSettingsSecurityScenarios = ['ACTIVE', 'EMPTY', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED'] as const;
export type AdminSettingsSecurityScenario = (typeof AdminSettingsSecurityScenarios)[number];

export type AdminSecurityTab =
  | 'dashboard'
  | 'login-security'
  | 'active-sessions'
  | 'failed-logins'
  | 'blocked-users'
  | 'device-sessions'
  | 'events'
  | 'audit-trail';

export type AntiFraudSeverity = 'HIGH_RISK' | 'MEDIUM_WARNING' | 'LOW_INFO';
export type AntiFraudEntityType = 'FEE_DISCOUNT' | 'SEAT_STATUS' | 'PAYMENT' | 'SECURITY_DEPOSIT' | 'EXPENSE_OVERRIDE';

export interface AntiFraudAuditRecord {
  id: string;
  timestamp: string;
  severity: AntiFraudSeverity;
  entityType: AntiFraudEntityType;
  actionTitle: string;
  targetEntity: string;
  oldValue: string;
  newValue: string;
  managerName: string;
  managerRole: string;
  branchName: string;
  justificationNotes: string;
  ipAddress: string;
}

export type AdminSecurityEventFilter = 'all' | 'password' | 'account' | '2fa' | 'session';
export type AdminSecurityEventCategory = Exclude<AdminSecurityEventFilter, 'all'>;
export type AdminSecuritySemanticTone = 'info' | 'danger' | 'success' | 'warning';

export interface AdminSecurityEvent {
  id: string;
  timeKey?: string;
  actionKey?: string;
  userKey?: string;
  operation?: string;
  outcome?: string;
  actorName?: string;
  actorEmail?: string | null;
  reason?: string | null;
  ipAddress?: string | null;
  occurredAt?: string;
  category: AdminSecurityEventCategory;
  tone: AdminSecuritySemanticTone;
}

export interface AdminSecurityPolicyRecord {
  id: string;
  libraryId: string;
  mfaRequired: boolean;
  sessionTimeoutMinutes: number;
  maxFailedAttempts: number;
  ipAllowlist: string[];
  updatedAt: string;
}

export interface AdminSecuritySessionRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: string;
  device: string;
  browser: string | null;
  location: string | null;
  ipAddress: string | null;
  lastSeenAt: string;
  startedAt: string | null;
  current: boolean;
}

export interface AdminSecurityFailedLoginRecord {
  id: string;
  userId: string | null;
  account: string;
  ipAddress: string | null;
  device: string | null;
  browser: string | null;
  failureReason: string | null;
  occurredAt: string;
}

export interface AdminSecurityManagedUserRecord {
  id: string;
  displayName: string;
  email: string;
  role: string;
  status: 'ACTIVE' | 'LOCKED';
  lockedAt: string | null;
  lockReason: string | null;
}

export interface AdminSettingsSecurityHarnessProps {
  children: ReactNode;
  scenario?: AdminSettingsSecurityScenario;
}

export type AdminSecurityEventFilterOptionLabelKey = 'FILTER_ALL_EVENTS' | 'FILTER_PASSWORD_CHANGES' | 'FILTER_ACCOUNT_ACTIONS' | 'FILTER_TWO_FACTOR' | 'FILTER_SESSION_ACTIONS';
export type AdminSecurityNavigationItemLabelKey = 'NAV_DASHBOARD' | 'NAV_LOGIN_SECURITY' | 'NAV_ACTIVE_SESSIONS' | 'NAV_FAILED_LOGINS' | 'NAV_BLOCKED_USERS' | 'NAV_DEVICE_SESSIONS' | 'NAV_EVENTS' | 'NAV_AUDIT_TRAIL';
