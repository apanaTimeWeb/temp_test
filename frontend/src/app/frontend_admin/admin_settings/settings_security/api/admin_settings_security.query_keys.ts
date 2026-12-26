import { getCurrentUser } from '@/lib/auth';

export interface AdminSettingsSecurityQueryScope {
  role?: string | null;
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export function readAdminSecurityQueryScope(branchId?: string | null): AdminSettingsSecurityQueryScope {
  const user = getCurrentUser?.('admin') ?? null;
  return {
    role: typeof user?.role === 'string' && user.role ? user.role : 'admin',
    libraryId: typeof user?.tenantId === 'string' ? user.tenantId : null,
    branchId: branchId ?? 'all',
    userId: typeof user?.id === 'string' ? user.id : null,
  };
}

export function buildSettingsSecurityScopeKey(scope?: AdminSettingsSecurityQueryScope): string {
  return [
    scope?.role ?? 'admin',
    scope?.libraryId ?? '',
    scope?.branchId ?? 'all',
    scope?.userId ?? '',
  ].join('|');
}

function normalizeScope(scope?: AdminSettingsSecurityQueryScope) {
  return {
    role: scope?.role ?? 'admin',
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
    userId: scope?.userId ?? null,
  };
}

export const ADMIN_SETTINGS_SECURITY_QUERY_KEYS = {
  all: ['admin', 'settings', 'security'] as const,
  policyRoot: () => [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.all, 'policy'] as const,
  policy: (scope?: AdminSettingsSecurityQueryScope) =>
    [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.policyRoot(), normalizeScope(scope)] as const,
  fraudAlertsRoot: () => [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.all, 'fraud-alerts'] as const,
  fraudAlerts: (scope?: AdminSettingsSecurityQueryScope) =>
    [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.fraudAlertsRoot(), normalizeScope(scope)] as const,
  sessionsRoot: () => [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.all, 'sessions'] as const,
  sessions: (scope?: AdminSettingsSecurityQueryScope) =>
    [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.sessionsRoot(), normalizeScope(scope)] as const,
  failedLoginsRoot: () => [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.all, 'failed-logins'] as const,
  failedLogins: (scope?: AdminSettingsSecurityQueryScope) =>
    [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.failedLoginsRoot(), normalizeScope(scope)] as const,
  usersRoot: () => [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.all, 'users'] as const,
  users: (scope?: AdminSettingsSecurityQueryScope) =>
    [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.usersRoot(), normalizeScope(scope)] as const,
  eventsRoot: () => [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.all, 'events'] as const,
  events: (category: string, scope?: AdminSettingsSecurityQueryScope) =>
    [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.eventsRoot(), category, normalizeScope(scope)] as const,
  mfaStatusRoot: () => [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.all, 'mfa-status'] as const,
  mfaStatus: (scope?: AdminSettingsSecurityQueryScope) =>
    [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.mfaStatusRoot(), normalizeScope(scope)] as const,
} as const;
