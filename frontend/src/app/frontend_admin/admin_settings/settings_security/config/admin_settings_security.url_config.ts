/** Canonical module routes/API endpoints and cohesive module-owned configuration constants. */
import type { AdminSecurityEventFilter,AdminSecurityEventFilterOptionLabelKey,AdminSecurityNavigationItemLabelKey,AdminSecurityTab } from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import type { LucideIcon } from 'lucide-react';
import { Ban,BellRing,KeyRound,Laptop,MonitorSmartphone,ShieldAlert,XOctagon } from 'lucide-react';


/** Canonical route and API contract for admin_settings_security; API entries are source-observed only. */
export const ADMIN_SETTINGS_SECURITY_ROUTES = {
  ROOT: "/admin/admin_settings/settings_security",
} as const;

export const ADMIN_SETTINGS_SECURITY_API = {
  GET: '/api/v1/admin/settings/security/policy',
  UPDATE: '/api/v1/admin/settings/security/policy',
  FRAUD_ALERTS: '/api/v1/admin/settings/security/fraud-alerts',
  SESSIONS: '/api/v1/admin/settings/security/sessions',
  REVOKE_SESSION: (sessionId: string) => `/api/v1/admin/settings/security/sessions/${encodeURIComponent(sessionId)}`,
  FAILED_LOGINS: '/api/v1/admin/settings/security/failed-logins',
  USERS: '/api/v1/admin/settings/security/users',
  UPDATE_USER_STATUS: (userId: string) => `/api/v1/admin/settings/security/users/${encodeURIComponent(userId)}/status`,
  EVENTS: '/api/v1/admin/settings/security/events',
} as const;

/** Backward-compatible route constant for existing consumers. */
export const ADMIN_SETTINGS_SECURITY_CANONICAL_ROUTE = ADMIN_SETTINGS_SECURITY_ROUTES.ROOT;

export const ADMIN_SECURITY_ROOT = ADMIN_SETTINGS_SECURITY_ROUTES.ROOT;

export const ADMIN_SECURITY_URLS = { ROOT: ADMIN_SECURITY_ROOT } as const;

export interface AdminSecurityEventFilterOption {
  value: AdminSecurityEventFilter;
  labelKey: AdminSecurityEventFilterOptionLabelKey;
}

export const ADMIN_SECURITY_EVENT_FILTERS: readonly AdminSecurityEventFilterOption[] = [
  { value: 'all', labelKey: 'FILTER_ALL_EVENTS' },
  { value: 'password', labelKey: 'FILTER_PASSWORD_CHANGES' },
  { value: 'account', labelKey: 'FILTER_ACCOUNT_ACTIONS' },
  { value: '2fa', labelKey: 'FILTER_TWO_FACTOR' },
  { value: 'session', labelKey: 'FILTER_SESSION_ACTIONS' },
] as const;

export interface AdminSecurityNavigationItem {
  id: AdminSecurityTab;
  labelKey: AdminSecurityNavigationItemLabelKey;
  icon: LucideIcon;
}

/** Navigation is owned by this feature; labels resolve in the ADMIN_SECURITY catalog. */
export const ADMIN_SECURITY_NAV_ITEMS: readonly AdminSecurityNavigationItem[] = [
  { id: 'active-sessions', labelKey: 'NAV_ACTIVE_SESSIONS', icon: MonitorSmartphone },
  { id: 'login-security', labelKey: 'NAV_LOGIN_SECURITY', icon: KeyRound },
  { id: 'device-sessions', labelKey: 'NAV_DEVICE_SESSIONS', icon: Laptop },
  { id: 'failed-logins', labelKey: 'NAV_FAILED_LOGINS', icon: XOctagon },
  { id: 'blocked-users', labelKey: 'NAV_BLOCKED_USERS', icon: Ban },
  { id: 'events', labelKey: 'NAV_EVENTS', icon: BellRing },
  { id: 'audit-trail', labelKey: 'NAV_AUDIT_TRAIL', icon: ShieldAlert },
] as const;
