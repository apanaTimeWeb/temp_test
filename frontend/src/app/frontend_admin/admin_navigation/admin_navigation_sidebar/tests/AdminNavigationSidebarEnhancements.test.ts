import {
  ADMIN_NAVIGATION_GROUPS,
  ADMIN_SIDEBAR_NAV,
} from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/config/admin_navigation_sidebar_navigation_constants';
import {
  isGroupActive,
  isSidebarLinkActive,
  isSubmoduleActive,
  normalizePath,
} from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/utils/AdminNavigationSidebarPathUtils';
import { describe, expect, it } from 'vitest';

describe('AdminNavigationSidebar Enhancements', () => {
  it('normalizes legacy prefix, query string, hash fragment, trailing slash, and null safely', () => {
    expect(normalizePath(null)).toBe('');
    expect(normalizePath(undefined)).toBe('');
    expect(normalizePath('/frontend_admin/admin_settings/settings_profile/?view=edit#top')).toBe(
      '/admin/admin_settings/settings_profile',
    );
    expect(normalizePath('/admin/admin_members/members_directory/')).toBe(
      '/admin/admin_members/members_directory',
    );
  });

  it('matches active submodules accurately including nested paths without false positives', () => {
    expect(isSubmoduleActive('/admin/admin_settings/settings_security', '/admin/admin_settings/settings_security')).toBe(true);
    expect(isSubmoduleActive('/admin/admin_settings/settings_security/details', '/admin/admin_settings/settings_security')).toBe(true);
    expect(isSubmoduleActive('/admin/admin_settings/settings_profile', '/admin/admin_settings/settings_security')).toBe(false);
    expect(isSubmoduleActive('/admin/admin_seats', '')).toBe(false);
  });

  it('marks parent navigation group active from primary route or any child submodule route', () => {
    const settingsGroup = ADMIN_NAVIGATION_GROUPS.find((g) => g.id === 'settings');
    expect(settingsGroup).toBeDefined();
    if (!settingsGroup) return;

    expect(isGroupActive('/admin/admin_settings', settingsGroup)).toBe(true);
    expect(isGroupActive('/admin/admin_settings/settings_support?view=announcements', settingsGroup)).toBe(true);
    expect(isGroupActive('/admin/admin_staff/staff_payroll', settingsGroup)).toBe(false);
  });

  it('matches collapsed sidebar primary links accurately for exact and nested paths', () => {
    expect(isSidebarLinkActive('/admin/admin_finance', '/admin/admin_finance')).toBe(true);
    expect(isSidebarLinkActive('/admin/admin_finance/finance_payments', '/admin/admin_finance')).toBe(true);
    expect(isSidebarLinkActive('/admin/admin_accounting/accounts_expenses', '/admin/admin_finance')).toBe(false);
  });

  it('registers all 11 canonical domains and all 34 business submodules with unique hrefs', () => {
    expect(ADMIN_SIDEBAR_NAV).toHaveLength(11);
    expect(ADMIN_NAVIGATION_GROUPS).toHaveLength(11);
    const allSubmoduleHrefs = ADMIN_NAVIGATION_GROUPS.flatMap((g) => g.submodules.map((s) => s.href));
    expect(allSubmoduleHrefs).toHaveLength(34);
    expect(new Set(allSubmoduleHrefs).size).toBe(34);
  });
});
