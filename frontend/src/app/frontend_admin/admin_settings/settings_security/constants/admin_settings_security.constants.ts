import type { AdminSecurityEventFilter, AdminSecurityEventFilterOptionLabelKey, AdminSecurityNavigationItemLabelKey, AdminSecurityTab } from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import { StatusCodes } from 'http-status-codes';
import type { LucideIcon } from 'lucide-react';
import { Ban, BellRing, KeyRound, Laptop, MonitorSmartphone, ShieldAlert, XOctagon } from 'lucide-react';

// RESPONSIBILITY: HTTP status, filters, navigation metadata, and structural skeleton constants owned by admin_settings / settings_security.

export const ADMIN_SETTINGS_SECURITY_HTTP_STATUS = {
  OK: StatusCodes.OK,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
} as const;

export const ADMIN_SETTINGS_SECURITY_SKELETON_ROWS = [
  'security-skel-row-1',
  'security-skel-row-2',
  'security-skel-row-3',
  'security-skel-row-4',
] as const;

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
