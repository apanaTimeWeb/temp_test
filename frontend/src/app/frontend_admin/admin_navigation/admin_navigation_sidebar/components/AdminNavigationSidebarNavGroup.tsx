'use client';
// RESPONSIBILITY: Renders an accessible domain accordion group and its submodule links inside AdminNavigationSidebar.

import {
ADMIN_NAV_GROUP_COLORS,
ADMIN_NAV_SUBMODULE_COLORS,
DEFAULT_ADMIN_NAV_COLOR,
} from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/config/admin_navigation_sidebar_colors';
import type { AdminNavigationGroup } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/types/AdminNavigationSidebarTypes';
import { ChevronDown, Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

interface AdminNavigationSidebarNavGroupProps {
  group: AdminNavigationGroup;
  isGroupOpen: boolean;
  activeGroup: boolean;
  pathname: string | null;
  onToggleGroup: (id: string) => void;
  onLinkClick: () => void;
  isSubmoduleActive: (currentPath: string, subHref: string) => boolean;
  lockedHrefs?: ReadonlySet<string>;
}

export function AdminNavigationSidebarNavGroup({
  group,
  isGroupOpen,
  activeGroup,
  pathname,
  onToggleGroup,
  onLinkClick,
  isSubmoduleActive,
  lockedHrefs,
}: AdminNavigationSidebarNavGroupProps) {
  const t = useTranslations('ADMIN_NAVIGATION');
  const groupLabel = t(group.labelKey) ?? group.label;
  const groupColor = ADMIN_NAV_GROUP_COLORS[group.id] ?? DEFAULT_ADMIN_NAV_COLOR;

  return (
    <div className="admin-sidebar-group-block">
      <button
        type="button"
        aria-expanded={isGroupOpen}
        aria-controls={`admin-sidebar-sublinks-${group.id}`}
        onClick={() => onToggleGroup(group.id)}
        data-testid={
          group.id === 'dashboard'
            ? 'admin_sidebar-AdminShellSidebar-link-admin-admin-dashboard'
            : `admin_sidebar-AdminNavigationSidebar-group-${group.id}`
        }
        className={`admin-sidebar-group-btn min-h-11 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
          activeGroup ? 'is-active' : ''
        }`}
      >
        <span className="admin-sidebar-group-label">{groupLabel}</span>
        <ChevronDown
          size={13}
          strokeWidth={2}
          className={`admin-sidebar-group-chevron ${isGroupOpen ? 'is-expanded' : ''}`}
          aria-hidden="true"
        />
      </button>

      <div
        id={`admin-sidebar-sublinks-${group.id}`}
        hidden={!isGroupOpen}
        className="admin-sidebar-sublinks"
      >
        {group.submodules.map((sub) => {
          const subActive = isSubmoduleActive(pathname ?? '', sub.href);
          const SubIcon = sub.icon;
          const subLabel = t(sub.labelKey) ?? sub.label;
          const subColor = ADMIN_NAV_SUBMODULE_COLORS[sub.labelKey] ?? groupColor;
          const isLocked = lockedHrefs?.has(sub.href) ?? false;

          return (
            <Link
              key={sub.href}
              href={sub.href}
              onClick={onLinkClick}
              aria-current={subActive ? 'page' : undefined}
              data-locked={isLocked ? 'true' : undefined}
              data-testid={`admin_sidebar-AdminNavigationSidebar-link-${sub.href
                .replace(/[^a-zA-Z0-9]+/g, '-')
                .replace(/^-|-$/g, '')}`}
              className={`admin-sidebar-sublink min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                subActive ? 'admin-sidebar-sublink-active' : ''
              }`}
            >
              <span
                className={`admin-nav-icon-badge-sub ${subColor.badgeClass}${
                  subActive ? ' admin-nav-tint-active' : ''
                }`}
              >
                <SubIcon
                  size={15}
                  strokeWidth={2.2}
                  className="admin-sidebar-sublink-icon"
                  aria-hidden="true"
                />
              </span>
              <span className="admin-sidebar-sublink-label flex-1 truncate">{subLabel}</span>
              {isLocked && (
                <span
                  data-testid={`admin_sidebar-locked-badge-${sub.href.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '')}`}
                  className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-warning-bg px-1.5 py-0.5 text-xs font-semibold text-warning-text"
                >
                  <Lock size={11} strokeWidth={2} aria-hidden="true" />
                  <span>{t('FEATURE_UPGRADE_BADGE')}</span>
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default AdminNavigationSidebarNavGroup;
