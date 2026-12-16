// RESPONSIBILITY: Define canonical route/configuration constants for navigation shell; it does not perform navigation or network I/O itself.
// FLOW: Feature/navigation caller -> superadmin_navigation/navigation_shell/config/superadmin_navigation_shell.url_config.ts -> typed constants -> owning route or API caller.

import * as part1 from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_shell_domain_urls_part1.config';
import * as part2 from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_shell_domain_urls_part2.config';

/** Canonical route contract; every value is retained from a pre-existing verified route constant. */
export const SUPERADMIN_NAVIGATION_SHELL_ROUTES = {
  SUPERADMIN_NAVIGATION_URLS: part1.SUPERADMIN_NAVIGATION_URLS,
  SUPERADMIN_NAVIGATION_SHELL_URLS: part1.SUPERADMIN_NAVIGATION_SHELL_URLS,
  SUPERADMIN_ACCOUNTING_URLS: part1.SUPERADMIN_ACCOUNTING_URLS,
  SUPERADMIN_ANALYTICS_URLS: part1.SUPERADMIN_ANALYTICS_URLS,
  SUPERADMIN_AUDIT_URLS: part1.SUPERADMIN_AUDIT_URLS,
  SUPERADMIN_BACKUP_URLS: part1.SUPERADMIN_BACKUP_URLS,
  SUPERADMIN_BILLING_URLS: part1.SUPERADMIN_BILLING_URLS,
  SUPERADMIN_COMMUNICATION_URLS: part1.SUPERADMIN_COMMUNICATION_URLS,
  SUPERADMIN_DASHBOARD_URLS: part1.SUPERADMIN_DASHBOARD_URLS,
  SUPERADMIN_DATA_MANAGEMENT_URLS: part1.SUPERADMIN_DATA_MANAGEMENT_URLS,
  SUPERADMIN_FACILITIES_URLS: part1.SUPERADMIN_FACILITIES_URLS,
  SUPERADMIN_LIBRARIES_URLS: part2.SUPERADMIN_LIBRARIES_URLS,
  SUPERADMIN_LIBRARY_OPERATIONS_URLS: part2.SUPERADMIN_LIBRARY_OPERATIONS_URLS,
  SUPERADMIN_MEMBER_FINANCE_URLS: part2.SUPERADMIN_MEMBER_FINANCE_URLS,
  SUPERADMIN_PLANS_URLS: part2.SUPERADMIN_PLANS_URLS,
  SUPERADMIN_PROFILE_URLS: part2.SUPERADMIN_PROFILE_URLS,
  SUPERADMIN_SECURITY_URLS: part2.SUPERADMIN_SECURITY_URLS,
  SUPERADMIN_SETTINGS_URLS: part2.SUPERADMIN_SETTINGS_URLS,
  SUPERADMIN_STUDENT_OPERATIONS_URLS: part2.SUPERADMIN_STUDENT_OPERATIONS_URLS,
  SUPERADMIN_SUBSCRIPTIONS_URLS: part2.SUPERADMIN_SUBSCRIPTIONS_URLS,
  SUPERADMIN_SUPPORT_URLS: part2.SUPERADMIN_SUPPORT_URLS,
  SUPERADMIN_SYSTEM_HEALTH_URLS: part2.SUPERADMIN_SYSTEM_HEALTH_URLS,
  SUPERADMIN_USERS_URLS: part2.SUPERADMIN_USERS_URLS,
  SUPERADMIN_NAVIGATION_DOMAIN_URLS: part2.SUPERADMIN_NAVIGATION_DOMAIN_URLS,
} as const;

/** Verified 1:1 API endpoints owned exclusively by superadmin-navigation/navigation-shell. */
export const SUPERADMIN_NAVIGATION_SHELL_API = {
  context: '/api/v1/superadmin/navigation/shell/context',
  alerts: '/api/v1/superadmin/navigation/shell/alerts',
  markAlertRead: (id: string) =>
    `/api/v1/superadmin/navigation/shell/alerts/${encodeURIComponent(id)}/read`,
  markAllAlertsRead: '/api/v1/superadmin/navigation/shell/alerts/read-all',
  preferences: '/api/v1/superadmin/navigation/shell/preferences',
  signOut: '/api/v1/superadmin/navigation/shell/sign-out',
} as const;
