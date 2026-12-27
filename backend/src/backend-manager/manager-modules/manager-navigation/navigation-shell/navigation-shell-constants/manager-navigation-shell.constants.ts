// RESPONSIBILITY: Centralized constants, error codes, and SQL limits for manager-navigation/navigation-shell (Rule 5).
// FLOW: navigation-shell repositories/services/exceptions/controllers -> manager-navigation-shell.constants

/** Maximum number of header notifications returned per query. */
export const MANAGER_NAVIGATION_NOTIFICATION_LIMIT = 20;

/** Canonical user status required for active header profile lookups. */
export const MANAGER_NAVIGATION_ACTIVE_USER_STATUS = 'ACTIVE';

/** Default fallback branch label when a manager operates across all branches. */
export const MANAGER_NAVIGATION_ALL_BRANCHES_LABEL = 'All Branches';

/** Default fallback category when a notification record omits category. */
export const MANAGER_NAVIGATION_DEFAULT_CATEGORY = 'General';

/** Default notification priority when a record omits priority. */
export const MANAGER_NAVIGATION_DEFAULT_PRIORITY = 'info';

/** Structured domain error codes emitted by manager-navigation/navigation-shell (Rule 64). */
export const MANAGER_NAVIGATION_ERROR_CODES = {
  DATABASE_UNAVAILABLE: 'MANAGER.NAVIGATION.DATABASE_UNAVAILABLE',
  TENANT_CONTEXT_MISSING: 'AUTH.TENANT_CONTEXT.MISSING',
  ACTOR_CONTEXT_MISSING: 'AUTH.ACTOR_CONTEXT.MISSING',
  NOTIFICATION_NOT_FOUND: 'MANAGER.NAVIGATION.NOTIFICATION_NOT_FOUND',
  PROFILE_NOT_FOUND: 'MANAGER.NAVIGATION.PROFILE_NOT_FOUND',
  ENTITLEMENT_UNAVAILABLE: 'FEATURE.ENTITLEMENT.UNAVAILABLE',
} as const;

/** Structured domain success message codes emitted by manager-navigation/navigation-shell (Rule 107). */
export const MANAGER_NAVIGATION_MESSAGES = {
  NOTIFICATIONS_LISTED: 'MANAGER.NAVIGATION.NOTIFICATIONS_LISTED',
  NOTIFICATION_MARKED_READ: 'MANAGER.NAVIGATION.NOTIFICATION_MARKED_READ',
  NOTIFICATIONS_CLEARED: 'MANAGER.NAVIGATION.NOTIFICATIONS_CLEARED',
  PROFILE_LOADED: 'MANAGER.NAVIGATION.PROFILE_LOADED',
  ENTITLEMENTS_LOADED: 'MANAGER.NAVIGATION.ENTITLEMENTS_LOADED',
} as const;

/** UUID validation expression shared strictly within navigation-shell. */
export const MANAGER_NAVIGATION_UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
