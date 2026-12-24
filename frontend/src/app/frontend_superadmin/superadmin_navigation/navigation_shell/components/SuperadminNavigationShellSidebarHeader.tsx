'use client';
/** Responsibility: Fixed Superadmin Sidebar header containing brand identity, module filter search, and expand/collapse toggle. */
import Link from 'next/link';
import { BookOpen, ChevronsDownUp, ChevronsUpDown, Search, X } from 'lucide-react';
import { SUPERADMIN_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_routes';

interface SuperadminNavigationShellSidebarHeaderProps {
  sidebarQuery: string;
  onSidebarQueryChange: (value: string) => void;
  allExpanded: boolean;
  onToggleAll: () => void;
}

export default function SuperadminNavigationShellSidebarHeader({
  sidebarQuery,
  onSidebarQueryChange,
  allExpanded,
  onToggleAll,
}: SuperadminNavigationShellSidebarHeaderProps) {
  return (
    <div className="shrink-0 border-b border-border bg-sidebar/90 backdrop-blur-xl z-10">
      <div className="h-16 px-4 flex items-center">
        <Link
          href={SUPERADMIN_NAVIGATION_ROUTES.dashboard_overview}
          className="flex items-center gap-3 w-full no-underline group"
        >
          <div className="w-9 h-9 rounded-xl bg-primary p-0.5 shadow-card motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-105 shrink-0">
            <div className="w-full h-full rounded-lg bg-card flex items-center justify-center">
              <BookOpen
                size={18}
                strokeWidth={2.2}
                className="text-primary-text"
              />
            </div>
          </div>
          <div className="flex flex-col min-w-0 justify-center">
            <div className="flex items-center leading-none">
              <span className="text-base font-extrabold tracking-tight text-text-primary">
                Library
              </span>
              <span className="text-base text-primary-text font-black ml-0.5">
                OS
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-extrabold uppercase tracking-widest bg-primary-subtle text-primary-text border border-border">
                Super Admin
              </span>
            </div>
          </div>
        </Link>
      </div>

      <div className="px-3 py-2 space-y-2 bg-surface border-t border-border">
        <div className="relative">
          <Search
            size={14}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-secondary"
            aria-hidden="true"
          />
          <input
            id="superadmin-sidebar-search"
            name="superadmin_sidebar_search"
            type="search"
            value={sidebarQuery}
            onChange={(e) => onSidebarQueryChange(e.target.value)}
            placeholder="Search modules..."
            aria-label="Search sidebar modules"
            data-testid="superadmin-sidebar-search-input"
            className="w-full min-h-11 rounded-lg border border-border bg-input pl-8 pr-7 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          {sidebarQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSidebarQueryChange('')}
              aria-label="Clear sidebar search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex min-h-8 min-w-8 items-center justify-center rounded p-0.5 text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
            >
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onToggleAll}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold text-primary-text hover:bg-surface-hover border border-border motion-safe:transition-all cursor-pointer"
            title={allExpanded ? 'Collapse all sub-modules' : 'Expand all sub-modules'}
            aria-label={allExpanded ? 'Collapse all sub-modules' : 'Expand all sub-modules'}
          >
            {allExpanded ? (
              <>
                <ChevronsDownUp size={10} />
                <span>Collapse</span>
              </>
            ) : (
              <>
                <ChevronsUpDown size={10} />
                <span>Expand All</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
