import type { AdminProfileNavigationItem } from '@/app/frontend_admin/admin_settings/settings_profile/types/AdminSettingsProfileTypes';
import { StatusCodes } from 'http-status-codes';
import { Building2, Clock, Crown, Edit3, Key, MonitorSmartphone, ShieldAlert, User } from 'lucide-react';

// RESPONSIBILITY: HTTP status, navigation metadata, and structural skeleton constants owned by admin_settings / settings_profile.

export const ADMIN_SETTINGS_PROFILE_HTTP_STATUS = {
  OK: StatusCodes.OK,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
} as const;

export const ADMIN_SETTINGS_PROFILE_SKELETON_ROWS = [
  'profile-skel-row-1',
  'profile-skel-row-2',
  'profile-skel-row-3',
  'profile-skel-row-4',
] as const;

/** Role/module-owned navigation metadata; translations are supplied by ADMIN_PROFILE locale catalogs. */
export const ADMIN_PROFILE_NAVIGATION_ITEMS: readonly AdminProfileNavigationItem[] = [
  { id: 'profile', labelKey: 'NAV_PROFILE', label: 'My Account', icon: User },
  { id: 'subscription', labelKey: 'NAV_SUBSCRIPTION', label: 'Platform Subscription', icon: Crown },
  { id: 'library', labelKey: 'NAV_LIBRARY', label: 'Library Details', icon: Building2 },
  { id: 'edit', labelKey: 'NAV_EDIT', label: 'Edit Profile', icon: Edit3 },
  { id: 'password', labelKey: 'NAV_PASSWORD', label: 'Change Password', icon: Key },
  { id: 'sessions', labelKey: 'NAV_SESSIONS', label: 'Active Sessions', icon: MonitorSmartphone },
  { id: 'history', labelKey: 'NAV_HISTORY', label: 'Login History', icon: Clock },
  { id: 'security', labelKey: 'NAV_SECURITY', label: 'Security', icon: ShieldAlert },
] as const;
