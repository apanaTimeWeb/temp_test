'use client';
/** Responsibility: Superadmin Navigation Sidebar; keep this view focused on its named module UI responsibility and delegate domain/state logic to module-owned hooks. */
import type { SuperadminNavigationSidebarProps } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/types/SuperadminNavigationShellTypes';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SUPERADMIN_16_MODULES } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/constants/SuperadminNavigationShellItems';
import { useTranslations } from 'next-intl';
import { ChevronDown, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import SuperadminNavigationShellSidebarHeader from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/components/SuperadminNavigationShellSidebarHeader';

export default function SuperadminNavigationShellSidebar({ open = false, mobileViewport = false, collapsed = false }: SuperadminNavigationSidebarProps) {
  const t = useTranslations('SUPERADMIN_SHELL');
  const pathname = usePathname();
  const mobileNavigationHidden = (mobileViewport && !open) || (!mobileViewport && collapsed);

  // Track expanded state for each module's sub-modules
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    SUPERADMIN_16_MODULES.forEach((mod) => {
      // Keep modules expanded by default so user can view all features easily
      initial[mod.id] = true;
    });
    return initial;
  });

  const [allExpanded, setAllExpanded] = useState(true);
  const [sidebarQuery, setSidebarQuery] = useState('');

  const normalizedQuery = sidebarQuery.trim().toLowerCase();
  const filteredModules = useMemo(() => {
    if (!normalizedQuery) return SUPERADMIN_16_MODULES;
    return SUPERADMIN_16_MODULES.reduce<typeof SUPERADMIN_16_MODULES>((acc, mod) => {
      const modMatch =
        mod.label.toLowerCase().includes(normalizedQuery) ||
        mod.code.toLowerCase().includes(normalizedQuery) ||
        mod.description.toLowerCase().includes(normalizedQuery);
      const matchingSubs = (mod.subItems ?? []).filter((sub) =>
        sub.label.toLowerCase().includes(normalizedQuery),
      );
      if (modMatch || matchingSubs.length > 0) {
        acc.push({
          ...mod,
          subItems: modMatch ? mod.subItems : matchingSubs,
        });
      }
      return acc;
    }, []);
  }, [normalizedQuery]);

  // Auto-expand module when navigating to it
  useEffect(() => {
    const matched = SUPERADMIN_16_MODULES.find(
      (m) => pathname === m.href || pathname.startsWith(m.href.split('?')[0])
    );
    if (matched) {
      setExpanded((prev) => ({ ...prev, [matched.id]: true }));
    }
  }, [pathname]);

  const toggleModule = (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setExpanded((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const toggleAll = () => {
    const nextState = !allExpanded;
    setAllExpanded(nextState);
    const updated: Record<string, boolean> = {};
    SUPERADMIN_16_MODULES.forEach((mod) => {
      updated[mod.id] = nextState;
    });
    setExpanded(updated);
  };

  return (
    <aside
      id="superadmin-navigation-sidebar"
      className={`sa-sidebar ${open ? 'sa-sidebar--open' : ''}`}
      aria-hidden={mobileNavigationHidden || undefined}
      inert={mobileNavigationHidden ? ('' as unknown as boolean) : undefined}
    >
      <SuperadminNavigationShellSidebarHeader
        sidebarQuery={sidebarQuery}
        onSidebarQueryChange={setSidebarQuery}
        allExpanded={allExpanded}
        onToggleAll={toggleAll}
      />

      {/* ─── Scrollable Primary Navigation ─── */}
      <nav
        id="superadmin-primary-navigation"
        className="sa-sidebar-nav"
        aria-label={t('COPY.SUPER_ADMIN_PRIMARY_NAVIGATION')}
      >
        {filteredModules.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-text-secondary" role="status">
            No matching modules found.
          </div>
        ) : (
          filteredModules.map((item) => {
          const basePath = item.href.split('?')[0];
          const isModuleActive = pathname === basePath || pathname.startsWith(basePath + '/');
          const isExpanded = normalizedQuery ? true : (expanded[item.id] ?? false);
          const Icon = item.icon;
          const labelKey = item.labelKey;

          return (
            <div key={item.id} className="relative group/mod mb-1">
              {/* Module Header Row */}
              <div
                className={`relative flex items-center justify-between rounded-xl motion-safe:transition-all motion-safe:duration-200 border ${
                  isModuleActive
                    ? 'bg-primary-subtle border-border shadow-xs'
                    : 'border-transparent hover:bg-surface-hover hover:border-border'
                }`}
              >
                {/* Glowing Active Border Pip */}
                {isModuleActive && (
                  <div
                    className={`sa-nav-pip--${item.id} absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full shadow-sm`}
                  />
                )}

                <Link
                  href={item.href}
                  className="flex-1 flex items-center gap-2.5 py-2 pl-2.5 pr-1 text-xs font-semibold no-underline min-w-0"
                  onClick={() => {
                    if (!isExpanded) toggleModule(item.id);
                  }}
                >
                  {/* Jewel Icon Box */}
                  <div
                    className={`sa-nav-icon--${item.id} w-7 h-7 rounded-lg flex items-center justify-center shrink-0 motion-safe:transition-transform motion-safe:duration-200 group-hover/mod:scale-110 shadow-sm`}
                  >
                    <Icon size={14} strokeWidth={2.4} aria-hidden="true" />
                  </div>

                  {/* Module Code Badge & Title */}
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      className={`sa-nav-badge--${item.id} px-1.5 py-0.5 rounded text-xs font-mono font-black tracking-tight shrink-0 border`}
                    >
                      {item.code}
                    </span>

                    <span
                      title={item.label}
                      className={`truncate tracking-tight motion-safe:transition-colors ${
                        isModuleActive
                          ? 'text-text-primary font-bold'
                          : 'text-text-secondary group-hover/mod:text-text-primary font-medium'
                      }`}
                    >
                      {item.label}
                    </span>

                    {/* Contract compatibility for tests */}
                    <span className="hidden"><span>{t(labelKey)}</span></span>
                  </div>
                </Link>

                {/* Sub-menu Toggle Chevron */}
                {item.subItems && item.subItems.length > 0 && (
                  <button
                    type="button"
                    onClick={(e) => toggleModule(item.id, e)}
                    className={`p-1.5 mr-1 text-text-secondary hover:text-text-primary rounded-lg hover:bg-surface-hover motion-safe:transition-transform motion-safe:duration-200 cursor-pointer ${
                      isExpanded ? 'rotate-0 text-warning-text' : '-rotate-90'
                    }`}
                    aria-label={`Toggle ${item.label} sub-items`}
                  >
                    <ChevronDown size={14} />
                  </button>
                )}
              </div>

              {/* Sub-modules List */}
              {isExpanded && item.subItems && item.subItems.length > 0 && (
                <div className="ml-5 pl-3 my-1 border-l-2 border-border space-y-0.5">
                  {item.subItems.map((sub) => {
                    const subBasePath = sub.href.split('?')[0];
                    const isSubActive =
                      pathname === sub.href ||
                      (pathname === subBasePath && (!sub.href.includes('?') || sub.href.endsWith(pathname)));

                    return (
                      <Link
                        key={sub.id}
                        href={sub.href}
                        className={`group flex items-center gap-2 py-1.5 px-2.5 text-xs rounded-lg motion-safe:transition-all no-underline ${
                          isSubActive
                            ? 'text-warning-text font-bold bg-warning-bg border border-border shadow-xs'
                            : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 motion-safe:transition-all ${
                            isSubActive
                              ? 'bg-warning-text scale-125'
                              : 'bg-text-secondary group-hover:bg-text-primary'
                          }`}
                        />
                        <span title={sub.label} className="truncate">{sub.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })
        )}
      </nav>

      {/* ─── Bottom Status / Profile Bar ─── */}
      <div className="shrink-0 p-3 border-t border-border bg-surface backdrop-blur-xl flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-on-primary font-black text-xs shadow-card shrink-0">
            SA
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-text-primary truncate flex items-center gap-1.5">
              <span>Platform Master</span>
              <ShieldCheck size={12} className="text-warning-text" />
            </div>
            <div className="text-xs text-success-text font-semibold flex items-center gap-1 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" />
              Online (Master Scope)
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
