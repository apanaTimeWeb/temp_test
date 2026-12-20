import { ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/config/admin_navigation_sidebar.url_config';
import { ADMIN_SIDEBAR_NAV } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/config/admin_navigation_sidebar_navigation_constants';
import type { AdminNavItem } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/types/AdminNavigationSidebarTypes';
import { describe,expect,it } from 'vitest';

const EXPECTED_DOMAIN_DESTINATIONS = [
  ['DASHBOARD', '/admin/admin_dashboard'],
  ['MEMBERS', '/admin/admin_members'],
  ['SEATS', '/admin/admin_seats'],
  ['SHIFTS', '/admin/admin_shifts'],
  ['LOCKERS', '/admin/admin_lockers'],
  ['FINANCE', '/admin/admin_finance'],
  ['ACCOUNTING', '/admin/admin_accounting'],
  ['ASSETS', '/admin/admin_assets'],
  ['COMMUNICATION', '/admin/admin_communication'],
  ['STAFF', '/admin/admin_staff'],
  ['SETTINGS', '/admin/admin_settings'],
] as const;

describe('Admin primary navigation', () => {
  it('exposes exactly one clickable destination for each approved domain', () => {
    const clickable = ADMIN_SIDEBAR_NAV.filter((item) => 'href' in item) as Array<Extract<AdminNavItem, { href: string }> & { labelKey: string }>;
    expect(clickable.map((item) => item.labelKey)).toEqual(EXPECTED_DOMAIN_DESTINATIONS.map(([key]) => key));
    expect(clickable).toHaveLength(11);
    expect(new Set(clickable.map((item) => item.href)).size).toBe(11);
    expect(clickable.map((item) => item.href)).toEqual(EXPECTED_DOMAIN_DESTINATIONS.map(([, href]) => href));
    expect(clickable.every((item) => Object.values(ADMIN_ADMIN_NAVIGATION_SIDEBAR_ROUTES).includes(item.href as never))).toBe(true);
  });

  it('keeps all destinations in the canonical central route registry without view query parameters', async () => {
    const { ADMIN_ROUTES } = await import('@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes');
    const values = Object.values(ADMIN_ROUTES).filter((value): value is Extract<(typeof ADMIN_ROUTES)[keyof typeof ADMIN_ROUTES], string> => typeof value === 'string' && /^\/admin\/admin_[a-z0-9_]+\/[a-z0-9_]+$/.test(value));
    expect(new Set(values).size).toBe(values.length);
    expect(values.length).toBe(34);
    expect(values.every((value) => !value.includes('?view='))).toBe(true);
  });
});
