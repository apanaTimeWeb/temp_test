'use client';
// Responsibility: responsive admin sidebar presentation, search filtering, and accordion submodule navigation.

import {
ADMIN_NAVIGATION_GROUPS,
} from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/config/admin_navigation_sidebar_navigation_constants';
import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';
import type { AdminNavigationSidebarProps } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/types/AdminNavigationSidebarComponentTypes';
import {
isGroupActive,
isSubmoduleActive,
} from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/utils/AdminNavigationSidebarPathUtils';
import { AdminNavigationSidebarCollapsedNav } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/components/AdminNavigationSidebarCollapsedNav';
import { AdminNavigationSidebarNavGroup } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/components/AdminNavigationSidebarNavGroup';
import { AdminNavigationSidebarSearch } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/components/AdminNavigationSidebarSearch';
import {
BookOpen,
Menu,
Search,
X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback,useEffect,useMemo,useRef,useState } from 'react';

/**
 * @description Renders role-owned navigation, interactive search, expandable submodule accordions, and responsive drawer behavior.
 * @dependencies Consumes only role navigation configuration and zero-business dialog primitives.
 * @edge-case Nested routes auto-expand their parent domain group; mobile drawer closes after navigation.
 */
export function AdminNavigationSidebar({
  collapsed: controlledCollapsed,
  onToggle,
  mobileOpen: controlledMobileOpen,
  onMobileClose,
  lockedHrefs = [],
  hiddenHrefs = [],
}: AdminNavigationSidebarProps) {
  const t = useTranslations('ADMIN_NAVIGATION');
  const pathname = usePathname();
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);

  // Default all navigation domain accordion groups to expanded
  const [expandedGroups, setExpandedGroups] = useState<string[]>(() =>
    ADMIN_NAVIGATION_GROUPS.map((g) => g.id)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchFocusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (searchFocusTimerRef.current) {
        clearTimeout(searchFocusTimerRef.current);
      }
    };
  }, []);

  const collapsed = controlledCollapsed ?? internalCollapsed;
  const mobileOpen = controlledMobileOpen ?? internalMobileOpen;
  const closeMobile = useCallback(() => {
    if (onMobileClose) onMobileClose();
    else setInternalMobileOpen(false);
  }, [onMobileClose]);
  const toggle = onToggle ?? (() => setInternalCollapsed(v => !v));
  const sidebarRef = useRef<HTMLElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  // Focus trap, body scroll lock, and accessibility for mobile drawer
  useEffect(() => {
    if (!mobileOpen) {
      if (previouslyFocusedRef.current?.isConnected) {
        previouslyFocusedRef.current.focus();
      }
      previouslyFocusedRef.current = null;
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    previouslyFocusedRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusable = () =>
      sidebarRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
    const first = focusable()?.[0];
    (first ?? sidebarRef.current)?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMobile();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = Array.from(focusable() ?? []);
      if (!items.length) {
        event.preventDefault();
        sidebarRef.current?.focus();
        return;
      }
      const firstItem = items[0],
        lastItem = items[items.length - 1];
      if (!firstItem || !lastItem) return;
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen, closeMobile]);

  // Determine active group based on current pathname
  const activeGroupId = useMemo(() => {
    for (const group of ADMIN_NAVIGATION_GROUPS) {
      if (isGroupActive(pathname, group)) {
        return group.id;
      }
    }
    return null;
  }, [pathname]);

  // Auto-expand active group when navigating
  useEffect(() => {
    if (activeGroupId) {
      setExpandedGroups((prev) => (prev.includes(activeGroupId) ? prev : [...prev, activeGroupId]));
    }
  }, [activeGroupId]);

  const toggleGroup = useCallback((groupId: string) => {
    setExpandedGroups((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId],
    );
  }, []);

  const isSearching = searchQuery.trim().length > 0;
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const hiddenSet = useMemo(() => new Set(hiddenHrefs), [hiddenHrefs]);
  const lockedSet = useMemo(() => new Set(lockedHrefs), [lockedHrefs]);
  const visibleGroups = useMemo(
    () => ADMIN_NAVIGATION_GROUPS.map((g) => ({ ...g, submodules: g.submodules.filter((s) => !hiddenSet.has(s.href)) })).filter((g) => g.submodules.length > 0),
    [hiddenSet],
  );
  const filteredGroups = useMemo(() => {
    if (!isSearching) return visibleGroups;
    return visibleGroups.map((group) => {
      const groupLabel = (t(group.labelKey) ?? group.label).toLowerCase();
      const groupMatches = groupLabel.includes(normalizedQuery);
      return { ...group, submodules: group.submodules.filter((sub) => groupMatches || (t(sub.labelKey) ?? sub.label).toLowerCase().includes(normalizedQuery) || sub.href.toLowerCase().includes(normalizedQuery)) };
    }).filter((group) => group.submodules.length > 0);
  }, [isSearching, normalizedQuery, t, visibleGroups]);

  const handleLinkClick = useCallback(() => {
    if (mobileOpen) closeMobile();
    if (isSearching) setSearchQuery('');
  }, [mobileOpen, closeMobile, isSearching]);

  const expanded = !collapsed || mobileOpen;

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="admin-sidebar-backdrop cursor-pointer"
          onClick={closeMobile}
          aria-label={t('CLOSE_NAVIGATION')}
        />
      )}
      <aside
        ref={sidebarRef}
        tabIndex={mobileOpen ? -1 : undefined}
        role={mobileOpen ? 'dialog' : undefined}
        aria-modal={mobileOpen ? true : undefined}
        aria-label={mobileOpen ? t('ADMIN_NAVIGATION') : undefined}
        data-testid="admin-sidebar"
        className={`admin-sidebar ${collapsed ? 'admin-sidebar-collapsed' : 'admin-sidebar-expanded'} ${
          mobileOpen ? 'admin-sidebar-mobile-open' : ''
        }`}
      >
        <div className="admin-sidebar-logo-row">
          <button
            data-testid="admin_sidebar-AdminNavigationSidebar-control-001"
            type="button"
            className="admin-sidebar-toggle min-h-11 min-w-11 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
            onClick={mobileOpen ? closeMobile : toggle}
            aria-expanded={mobileOpen ? true : !collapsed}
            aria-label={mobileOpen ? t('CLOSE_SIDEBAR') : t('TOGGLE_SIDEBAR')}
          >
            {mobileOpen ? <X size={18} strokeWidth={2} aria-hidden="true" /> : <Menu size={18} strokeWidth={2} aria-hidden="true" />}
          </button>
          {expanded && (
            <Link
              href={ADMIN_ROUTES.DASHBOARD}
              className="admin-sidebar-brand-link group min-w-0 flex-1"
              onClick={mobileOpen ? closeMobile : undefined}
            >
              <span className="admin-sidebar-brand-mark shrink-0" aria-hidden="true">
                <BookOpen size={18} strokeWidth={2.2} className="text-on-primary motion-safe:transition-transform motion-safe:duration-slow motion-safe:group-hover:scale-110" />
              </span>
              <div className="flex flex-col min-w-0 justify-center">
                <span className="admin-sidebar-brand-name flex items-center leading-none">
                  <span className="text-text-primary font-extrabold tracking-tight">{t('BRAND_PREFIX')}</span>
                  <span className="text-primary-text font-black ms-0.5">{t('BRAND_SUFFIX')}</span>
                </span>
                <span className="text-xs font-bold uppercase tracking-normal text-primary-text leading-none mt-1 truncate">
                  {t('ADMINISTRATOR') ?? 'Admin'}
                </span>
              </div>
            </Link>
          )}
        </div>

        <AdminNavigationSidebarSearch
          expanded={expanded}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onCollapsedToggle={() => {
            toggle();
            if (searchFocusTimerRef.current) {
              clearTimeout(searchFocusTimerRef.current);
            }
            searchFocusTimerRef.current = setTimeout(() => {
              searchFocusTimerRef.current = null;
              searchInputRef.current?.focus();
            }, 150);
          }}
          searchInputRef={searchInputRef}
        />

        <nav className="admin-sidebar-nav" aria-label={t('ADMIN_NAVIGATION')} data-testid="admin-navigation">
          {!expanded ? (
            <AdminNavigationSidebarCollapsedNav
              pathname={pathname}
              mobileOpen={mobileOpen}
              onMobileClose={closeMobile}
              hiddenHrefs={hiddenHrefs}
              lockedHrefs={lockedHrefs}
            />
          ) : filteredGroups.length === 0 ? (
            <div className="admin-sidebar-search-empty" role="status" data-testid="admin-sidebar-search-empty">
              <Search size={24} className="admin-sidebar-search-empty-icon" aria-hidden="true" />
              <p className="admin-sidebar-search-empty-title">{t('NO_MATCHING_MODULES') ?? 'No matching modules'}</p>
              <p className="admin-sidebar-search-empty-sub">
                {t('NO_RESULTS_FOR') ?? 'No results for'} &ldquo;{searchQuery}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="admin-sidebar-search-empty-btn min-h-11 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid="admin-sidebar-search-empty-clear"
              >
                {t('CLEAR_SEARCH') ?? 'Clear search'}
              </button>
            </div>
          ) : (
            filteredGroups.map((group) => (
              <AdminNavigationSidebarNavGroup
                key={group.id}
                group={group}
                isGroupOpen={isSearching ? true : expandedGroups.includes(group.id)}
                activeGroup={isGroupActive(pathname, group)}
                pathname={pathname}
                onToggleGroup={toggleGroup}
                onLinkClick={handleLinkClick}
                isSubmoduleActive={isSubmoduleActive}
                lockedHrefs={lockedSet}
              />
            ))
          )}
        </nav>
      </aside>
    </>
  );
}

export type { AdminNavigationSidebarProps };
