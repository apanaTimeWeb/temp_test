/** Canonical module routes/API endpoints and cohesive module-owned configuration constants. */
import type { AdminProfileNavigationItem } from '@/app/frontend_admin/admin_settings/settings_profile/types/AdminSettingsProfileTypes';
import { Clock, Crown, Edit3, Key, MonitorSmartphone, User } from 'lucide-react';

/** Canonical route and API contract for admin_settings_profile; API entries are source-observed only. */
export const ADMIN_SETTINGS_PROFILE_ROUTES = {
  ROOT: "/admin/admin_settings/settings_profile",
  SUBSCRIPTION_SUPPORT: "/admin/admin_settings/settings_support?topic=upgrade",
  BRANCHES: "/admin/admin_settings/settings_branches",
  SECURITY: "/admin/admin_settings/settings_security",
  DASHBOARD: "/admin/admin_dashboard/dashboard_overview",
} as const;

export const ADMIN_SETTINGS_PROFILE_API = {
  GET: '/api/v1/admin/settings/profile',
  UPDATE: '/api/v1/admin/settings/profile',
  CHANGE_PASSWORD: '/api/v1/admin/settings/profile/password',
  SUBSCRIPTION: '/api/v1/admin/settings/profile/subscription',
  SESSIONS: '/api/v1/admin/settings/profile/sessions',
  REVOKE_SESSION: (sessionId: string) => `/api/v1/admin/settings/profile/sessions/${encodeURIComponent(sessionId)}`,
  HISTORY: '/api/v1/admin/settings/profile/history',
} as const;

/** Backward-compatible route constant for existing consumers. */
export const ADMIN_SETTINGS_PROFILE_CANONICAL_ROUTE = ADMIN_SETTINGS_PROFILE_ROUTES.ROOT;

export const ADMIN_PROFILE_ROOT = ADMIN_SETTINGS_PROFILE_ROUTES.ROOT;

export const ADMIN_PROFILE_URLS = { ROOT: ADMIN_PROFILE_ROOT } as const;

/** Role/module-owned navigation metadata; translations are supplied by ADMIN_PROFILE locale catalogs. */
export const ADMIN_PROFILE_NAVIGATION_ITEMS: readonly AdminProfileNavigationItem[] = [
  { id: 'profile', labelKey: 'NAV_PROFILE', label: 'Profile Overview', icon: User },
  { id: 'subscription', labelKey: 'NAV_SUBSCRIPTION', label: 'Platform Subscription', icon: Crown },
  { id: 'edit', labelKey: 'NAV_EDIT', label: 'Edit Profile', icon: Edit3 },
  { id: 'password', labelKey: 'NAV_PASSWORD', label: 'Change Password', icon: Key },
  { id: 'sessions', labelKey: 'NAV_SESSIONS', label: 'Active Sessions', icon: MonitorSmartphone },
  { id: 'history', labelKey: 'NAV_HISTORY', label: 'Login History', icon: Clock },
] as const;

/**
 * Dedicated TanStack Query key registry for this autonomous submodule.
 *
 * This declaration reserves a namespaced cache-key shape only. It does not assert that a
 * live query, endpoint, response DTO, or cache invalidation flow is implemented. Introduce
 * consumers only after a verified module API/query contract exists.
 */
