'use client';

/**
 * Responsibility: Render the primary navigation shell and secondary tab bar for the Superadmin Usage domain.
 * Secondary Navigation Tabs:
 * 1. Usage Overview & Quotas (/superadmin/superadmin_usage/usage_overview)
 * 2. Branch & Quota Upgrade Requests (/superadmin/superadmin_usage/usage_quota_requests)
 */

import { SUPERADMIN_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_routes';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Gauge, GitBranch, ShieldCheck } from 'lucide-react';

interface UsageNavRouteConfig {
  key: 'usage_overview' | 'usage_quota_requests';
  label: string;
  badge: string;
  description: string;
  href: string;
  icon: typeof Gauge;
  theme: {
    activeCard: string;
    inactiveCard: string;
    activeIconTile: string;
    inactiveIconTile: string;
    activeTitle: string;
    activeBadge: string;
    pulseDot: string;
  };
}

export default function SuperadminUsageLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const routes: UsageNavRouteConfig[] = [
    {
      key: 'usage_overview',
      label: '08.1 Usage & Limit Monitoring',
      badge: '12 Resources Live',
      description: 'Allowed vs Current for Branches, Admins, Storage, Messages & APIs',
      href: SUPERADMIN_NAVIGATION_ROUTES.usage_overview,
      icon: Gauge,
      theme: {
        activeCard:
          'border-info-border bg-info-bg shadow-card ring-1 ring-focus-ring',
        inactiveCard:
          'border-border bg-card hover:border-info-border hover:bg-surface-hover hover:shadow-card',
        activeIconTile:
          'bg-info text-on-info shadow-card',
        inactiveIconTile:
          'bg-info-bg text-info-text border border-info-border motion-safe:group-hover:scale-105 group-hover:bg-info group-hover:text-on-info',
        activeTitle: 'text-text-primary font-extrabold',
        activeBadge: 'bg-info-bg text-info-text border-info-border',
        pulseDot: 'bg-info',
      },
    },
    {
      key: 'usage_quota_requests',
      label: '08.2 Quota Upgrade Requests',
      badge: 'Review & Action',
      description: 'SuperAdmin Approval/Rejection for 4th Branch & Quota Block Requests',
      href: SUPERADMIN_NAVIGATION_ROUTES.usage_quota_requests,
      icon: GitBranch,
      theme: {
        activeCard:
          'border-warning-border bg-warning-bg shadow-card ring-1 ring-focus-ring',
        inactiveCard:
          'border-border bg-card hover:border-warning-border hover:bg-surface-hover hover:shadow-card',
        activeIconTile:
          'bg-warning text-on-warning shadow-card',
        inactiveIconTile:
          'bg-warning-bg text-warning-text border border-warning-border motion-safe:group-hover:scale-105 group-hover:bg-warning group-hover:text-on-warning',
        activeTitle: 'text-text-primary font-extrabold',
        activeBadge: 'bg-warning-bg text-warning-text border-warning-border',
        pulseDot: 'bg-warning',
      },
    },
  ];

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
      {/* Secondary Navigation Header Tabs */}
      <div className="relative rounded-2xl border border-border bg-card backdrop-blur-xl p-4 sm:p-5 shadow-card">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-info shadow-card text-on-info">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-text-primary tracking-tight flex items-center gap-2">
                Usage & Limit Monitoring
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-success-bg text-success-text border border-success-border flex items-center gap-1 shadow-xs">
                  <ShieldCheck className="h-3 w-3" /> Zero Silent Extra Billing Guarantee
                </span>
              </h1>
              <p className="text-xs text-text-secondary mt-0.5">
                Track 12 core resource quotas across all libraries and manage branch expansion approval requests
              </p>
            </div>
          </div>
        </div>

        {/* Sub-module Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {routes.map((route) => {
            const isActive = pathname === route.href || pathname?.startsWith(route.href);
            const Icon = route.icon;

            return (
              <Link
                key={route.key}
                href={route.href}
                className={`group relative flex items-center justify-between rounded-xl border p-3.5 motion-safe:transition-all motion-safe:duration-200 ${
                  isActive ? route.theme.activeCard : route.theme.inactiveCard
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl motion-safe:transition-transform motion-safe:duration-200 ${
                      isActive ? route.theme.activeIconTile : route.theme.inactiveIconTile
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold truncate ${isActive ? route.theme.activeTitle : 'text-text-primary'}`}>
                        {route.label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-semibold ${
                          isActive ? route.theme.activeBadge : 'border-border bg-surface text-text-secondary'
                        }`}
                      >
                        {isActive && <span className={`h-1.5 w-1.5 rounded-full motion-safe:animate-pulse ${route.theme.pulseDot}`} />}
                        {route.badge}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary truncate mt-0.5">{route.description}</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ── Main Submodule Content ── */}
      <div className="w-full max-w-full min-w-0">{children}</div>
    </div>
  );
}