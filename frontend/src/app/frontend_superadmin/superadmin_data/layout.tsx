'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import {
  Archive,
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarClock,
  Gauge,
  RotateCcw,
} from 'lucide-react';
import { SUPERADMIN_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_routes';

// RESPONSIBILITY: Render secondary top tab navigation boundary for Superadmin Data, Backup & Disaster Recovery.
// FLOW: Domain route -> superadmin_data/layout.tsx -> role-level navigation and autonomous sub-module views.

const TABS = [
  {
    key: 'data_overview',
    label: 'DR Cockpit & RPO/RTO',
    href: SUPERADMIN_NAVIGATION_ROUTES.data_overview,
    icon: Gauge,
    color: 'pink',
    activeStyle: 'border-border-focus bg-purple-bg text-text-primary shadow-card',
    iconBoxActive: 'bg-primary border-border-focus text-on-primary shadow-card',
    iconBoxInactive: 'bg-purple-bg text-purple-text group-hover:text-text-primary group-hover:bg-surface-hover',
    dotColor: 'bg-purple-text',
  },
  {
    key: 'data_backup_operations',
    label: 'Backup Schedules & Policies',
    href: SUPERADMIN_NAVIGATION_ROUTES.data_backup_operations,
    icon: CalendarClock,
    color: 'amber',
    activeStyle: 'border-warning-border bg-warning-bg text-text-primary shadow-card',
    iconBoxActive: 'bg-warning border-warning-border text-on-warning shadow-card',
    iconBoxInactive: 'bg-warning-bg text-warning-text group-hover:text-text-primary group-hover:bg-surface-hover',
    dotColor: 'bg-warning',
  },
  {
    key: 'data_restore_operations',
    label: 'Restore & Sandbox Testing',
    href: SUPERADMIN_NAVIGATION_ROUTES.data_restore_operations,
    icon: RotateCcw,
    color: 'emerald',
    activeStyle: 'border-success-border bg-success-bg text-text-primary shadow-card',
    iconBoxActive: 'bg-success border-success-border text-on-success shadow-card',
    iconBoxInactive: 'bg-success-bg text-success-text group-hover:text-text-primary group-hover:bg-surface-hover',
    dotColor: 'bg-success',
  },
  {
    key: 'data_export_management',
    label: 'Tenant & Branch Export',
    href: SUPERADMIN_NAVIGATION_ROUTES.data_export_management,
    icon: ArrowUpFromLine,
    color: 'sky',
    activeStyle: 'border-info-border bg-info-bg text-text-primary shadow-card',
    iconBoxActive: 'bg-info border-info-border text-on-info shadow-card',
    iconBoxInactive: 'bg-info-bg text-info-text group-hover:text-text-primary group-hover:bg-surface-hover',
    dotColor: 'bg-info',
  },
  {
    key: 'data_import_migration',
    label: 'Data Import & Migration',
    href: SUPERADMIN_NAVIGATION_ROUTES.data_import_migration,
    icon: ArrowDownToLine,
    color: 'violet',
    activeStyle: 'border-border-focus bg-primary-subtle text-text-primary shadow-card',
    iconBoxActive: 'bg-primary border-border-focus text-on-primary shadow-card',
    iconBoxInactive: 'bg-primary-subtle text-primary-text group-hover:text-text-primary group-hover:bg-surface-hover',
    dotColor: 'bg-primary',
  },
  {
    key: 'data_archive_retention',
    label: 'Archive & Retention Rules',
    href: SUPERADMIN_NAVIGATION_ROUTES.data_archive_retention,
    icon: Archive,
    color: 'rose',
    activeStyle: 'border-danger-border bg-danger-bg text-text-primary shadow-card',
    iconBoxActive: 'bg-danger border-danger-border text-on-danger shadow-card',
    iconBoxInactive: 'bg-danger-bg text-danger-text group-hover:text-text-primary group-hover:bg-surface-hover',
    dotColor: 'bg-danger',
  },
] as const;

export default function SuperadminDataLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="w-full max-w-full min-w-0 p-0">
      {/* ── Sub-navigation Tab Bar ── */}
      <nav
        aria-label="Data, Backup and Disaster Recovery Navigation"
        className="mb-6 p-2 rounded-2xl border border-border bg-card shadow-card backdrop-blur-xl overflow-x-auto scrollbar-none"
        data-testid="superadmin_data-secondary-navigation"
      >
        <ul className="flex min-w-max items-center gap-2" role="list">
          {TABS.map((tab) => {
            const active =
              pathname === tab.href ||
              pathname.startsWith(tab.href + '/');
            const Icon = tab.icon;

            return (
              <li key={tab.key} className="min-w-0">
                <Link
                  href={tab.href}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative inline-flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-bold motion-safe:transition-all motion-safe:duration-300 ease-out cursor-pointer select-none active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                    active
                      ? `${tab.activeStyle}`
                      : 'border-transparent bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover hover:border-border shadow-xs'
                  }`}
                  data-testid={`superadmin_data-secondary-link-${tab.key}`}
                >
                  {/* Colorful Icon Container */}
                  <span
                    className={`p-1.5 rounded-lg border motion-safe:transition-all motion-safe:duration-300 shrink-0 ${
                      active
                        ? tab.iconBoxActive
                        : `${tab.iconBoxInactive} border-transparent group-hover:scale-110`
                    }`}
                  >
                    <Icon size={16} />
                  </span>

                  <span className="tracking-tight whitespace-nowrap">{tab.label}</span>

                  {/* Active Indicator Pulse Glow */}
                  {active && (
                    <span className="relative flex h-2 w-2 ml-1">
                      <span className={`absolute inline-flex h-full w-full motion-safe:animate-ping rounded-full ${tab.dotColor} opacity-75`} />
                      <span className={`relative inline-flex h-2 w-2 rounded-full ${tab.dotColor}`} />
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* ── Autonomous Sub-Module Content Slot ── */}
      <div className="w-full max-w-full min-w-0">{children}</div>
    </div>
  );
}
