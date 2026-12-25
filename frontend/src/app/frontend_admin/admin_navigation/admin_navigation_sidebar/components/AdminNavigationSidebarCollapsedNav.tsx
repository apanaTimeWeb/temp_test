'use client';
// Responsibility: AdminNavigationSidebarCollapsedNav component owned by admin_navigation_sidebar.

import {
ADMIN_NAV_GROUP_COLORS,
DEFAULT_ADMIN_NAV_COLOR,
} from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/config/admin_navigation_sidebar_colors';
import { ADMIN_NAVIGATION_GROUPS, ADMIN_SIDEBAR_NAV } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/config/admin_navigation_sidebar_navigation_constants';
import { isSidebarLinkActive } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/utils/AdminNavigationSidebarPathUtils';
import { Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

interface AdminNavigationSidebarCollapsedNavProps {
  pathname: string | null;
  mobileOpen: boolean;
  onMobileClose: () => void;
  hiddenHrefs?: readonly string[];
  lockedHrefs?: readonly string[];
}

export function AdminNavigationSidebarCollapsedNav({
  pathname,
  mobileOpen,
  onMobileClose,
  hiddenHrefs = [],
  lockedHrefs = [],
}: AdminNavigationSidebarCollapsedNavProps) {
  const t = useTranslations('ADMIN_NAVIGATION');
  const hiddenSet = new Set(hiddenHrefs);
  const lockedSet = new Set(lockedHrefs);

  return (
    <>
      {ADMIN_SIDEBAR_NAV.map((item) => {
        if ('group' in item) return null;
        const groupMeta = ADMIN_NAVIGATION_GROUPS.find((g) => g.primaryHref === item.href);
        const visibleSubs = groupMeta ? groupMeta.submodules.filter((s) => !hiddenSet.has(s.href)) : [];
        if (groupMeta && groupMeta.submodules.length > 0 && visibleSubs.length === 0) {
          return null;
        }
        const isPrimaryVisible = visibleSubs.some((s) => s.href === item.href) && !hiddenSet.has(item.href);
        const firstUnlockedSub = visibleSubs.find((s) => !lockedSet.has(s.href));
        const targetHref = isPrimaryVisible ? item.href : (firstUnlockedSub?.href ?? visibleSubs[0]?.href ?? item.href);
        const isGroupFullyLocked = visibleSubs.length > 0 && visibleSubs.every((s) => lockedSet.has(s.href));
        const Icon = item.icon;
        const active = pathname ? isSidebarLinkActive(pathname, targetHref) : false;
        const groupKey = item.labelKey ? item.labelKey.toLowerCase() : '';
        const colorMeta = ADMIN_NAV_GROUP_COLORS[groupKey] ?? DEFAULT_ADMIN_NAV_COLOR;
        const baseLabel = t(item.labelKey ?? item.label);
        const lockedLabel = t('LOCKED_SUFFIX');
        const accessibleLabel = isGroupFullyLocked ? `${baseLabel} (${lockedLabel})` : baseLabel;

        return (
          <Link
            data-testid={`admin_sidebar-AdminNavigationSidebar-link-${item.href
              .replace(/[^a-zA-Z0-9]+/g, '-')
              .replace(/^-|-$/g, '')}`}
            data-locked={isGroupFullyLocked ? 'true' : undefined}
            aria-current={active ? 'page' : undefined}
            key={item.href}
            href={targetHref}
            title={accessibleLabel}
            aria-label={accessibleLabel}
            onClick={mobileOpen ? onMobileClose : undefined}
            className={`admin-sidebar-link admin-sidebar-collapsed-link relative min-h-11 min-w-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 ${
              active ? 'admin-sidebar-link-active' : ''
            }`}
          >
            <span
              className={`admin-nav-icon-badge ${colorMeta.badgeClass}${
                active ? ' admin-nav-tint-active' : ''
              }`}
            >
              <Icon
                size={16}
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </span>
            {isGroupFullyLocked && (
              <span className="absolute right-1 top-1 rounded-full bg-warning-bg p-0.5 text-warning-text" aria-hidden="true">
                <Lock size={10} strokeWidth={2.2} />
              </span>
            )}
          </Link>
        );
      })}
    </>
  );
}

export default AdminNavigationSidebarCollapsedNav;
