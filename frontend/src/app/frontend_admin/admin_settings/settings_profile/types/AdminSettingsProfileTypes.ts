import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export const AdminSettingsProfileScenarios = [
  'ACTIVE_RECORDS',
  'EMPTY_DATA',
  'SERVER_500_ERROR',
  'NETWORK_TIMEOUT',
  'UNAUTHORIZED_401',
  'FORBIDDEN_403',
  'NETWORK_ERROR',
  'INVALID_RESPONSE',
] as const;
export type AdminSettingsProfileScenario = (typeof AdminSettingsProfileScenarios)[number];

export type AdminProfileTab = 'profile' | 'library' | 'subscription' | 'edit' | 'branches' | 'password' | '2fa' | 'dashboard' | 'sessions' | 'failed-logins' | 'blocked-users' | 'audit-trail' | 'history' | 'security';
export type AdminProfileNavigationItemLabelKey = 'NAV_PROFILE' | 'NAV_LIBRARY' | 'NAV_SUBSCRIPTION' | 'NAV_EDIT' | 'NAV_BRANCHES' | 'NAV_PASSWORD' | 'NAV_TWO_FACTOR' | 'NAV_DASHBOARD' | 'NAV_SESSIONS' | 'NAV_FAILED_LOGINS' | 'NAV_BLOCKED_USERS' | 'NAV_AUDIT_TRAIL' | 'NAV_HISTORY' | 'NAV_SECURITY';
export interface AdminProfileNavigationItem { id: AdminProfileTab; labelKey: AdminProfileNavigationItemLabelKey; label: string; icon: LucideIcon }

export interface AdminSettingsProfileHarnessProps { children: ReactNode; scenario?: AdminSettingsProfileScenario }
export interface AdminSettingsProfileFormProps { onDirtyChange: (isDirty: boolean) => void }
export interface AdminSettingsProfileUnsavedChangesDialogProps { open: boolean; onOpenChange: (open: boolean) => void; onStay: () => void; onLeave: () => void }
export type AdminSettingsProfileReadOnlyView = 'profile' | 'subscription' | 'history' | 'sessions';
export interface AdminSettingsProfileReadOnlyPanelsProps { view: AdminSettingsProfileReadOnlyView }

export interface AdminProfileSessionRecord {
  id: string;
  device: string;
  browser: string | null;
  location: string | null;
  ipAddress: string | null;
  lastSeenAt: string;
  startedAt: string | null;
  current: boolean;
}

export interface AdminProfileLoginHistoryRecord {
  id: string;
  occurredAt: string;
  ipAddress: string | null;
  device: string | null;
  browser: string | null;
  status: 'SUCCESS' | 'FAILED';
  failureReason: string | null;
}

export interface AdminProfileSignedInAccount {
  id: string;
  displayName: string | null;
  email: string | null;
  username: string | null;
  role: string | null;
}

export function extractSignedInAccount(profile: Record<string, unknown> | null | undefined): AdminProfileSignedInAccount | null {
  const raw = profile?.signedInAccount;
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.id !== 'string' || !rec.id.trim()) return null;
  return {
    id: rec.id,
    displayName: typeof rec.displayName === 'string' ? rec.displayName : null,
    email: typeof rec.email === 'string' ? rec.email : null,
    username: typeof rec.username === 'string' ? rec.username : null,
    role: typeof rec.role === 'string' ? rec.role : null,
  };
}

export interface AdminProfileQuotaUsage {
  used: number;
  total: number;
  limit?: number | null;
  isUnlimited?: boolean;
  isExceeded?: boolean;
  overBy?: number;
}

export interface AdminProfileStorageQuotaUsage {
  used: number | null;
  total: number;
  limit?: number | null;
  isUnlimited?: boolean;
  isExceeded?: boolean;
  overBy?: number;
  isTracked: boolean;
}

export interface AdminProfileSubscriptionSummary {
  planName: string;
  provider: string;
  billingCycle: string;
  status: string;
  subscriptionExpired?: boolean;
  hasSubscription?: boolean;
  currency: string;
  recurringAmountMinor: string | null;
  startsAt: string | null;
  expiresAt: string | null;
  daysRemaining: number;
  autoRenewal: boolean;
  licenseKey: string | null;
  supportLevel: string;
  features: string[];
  quotas: {
    branches: AdminProfileQuotaUsage;
    members?: AdminProfileQuotaUsage;
    seats: AdminProfileQuotaUsage;
    lockers?: AdminProfileQuotaUsage;
    messages: AdminProfileQuotaUsage;
    staff: AdminProfileQuotaUsage;
    admins?: AdminProfileQuotaUsage;
    storageBytes?: AdminProfileStorageQuotaUsage;
  };
}
