'use client';
/**
 * Responsibility: Render the primary navigation and layout boundary for the Superadmin Libraries domain.
 * Provides high-visibility, ultra-premium, vibrant colorful interactive buttons for:
 * 1. Libraries Overview
 * 2. Libraries Onboarding Setup
 * 3. Libraries Profile Configuration
 */
import { SUPERADMIN_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_routes';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Building2, Rocket, Sliders, ArrowUpRight } from 'lucide-react';

interface LibraryNavRouteConfig {
  key: 'libraries_overview' | 'libraries_onboarding_setup' | 'libraries_profile_configuration';
  labelKey: string;
  badge: string;
  description: string;
  href: string;
  icon: typeof Building2;
  theme: {
    activeCard: string;
    inactiveCard: string;
    activeIconTile: string;
    inactiveIconTile: string;
    activeTitle: string;
    activeBadge: string;
    pulseDot: string;
    glowBorder: string;
  };
}

export default function DomainLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations('SUPERADMIN_SETUP_WIZARD');

  const routes: LibraryNavRouteConfig[] = [
    {
      key: 'libraries_overview',
      labelKey: 'COPY.NAV_LIBRARIES_OVERVIEW',
      badge: 'Live Directory',
      description: 'Tenants & Metrics',
      href: SUPERADMIN_NAVIGATION_ROUTES.libraries_overview,
      icon: Building2,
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
        glowBorder: 'bg-info',
      },
    },
    {
      key: 'libraries_onboarding_setup',
      labelKey: 'COPY.NAV_LIBRARIES_ONBOARDING_SETUP',
      badge: '5-Step Wizard',
      description: 'Branch Launch Flow',
      href: SUPERADMIN_NAVIGATION_ROUTES.libraries_onboarding_setup,
      icon: Rocket,
      theme: {
        activeCard:
          'border-success-border bg-success-bg shadow-card ring-1 ring-focus-ring',
        inactiveCard:
          'border-border bg-card hover:border-success-border hover:bg-surface-hover hover:shadow-card',
        activeIconTile:
          'bg-success text-on-success shadow-card',
        inactiveIconTile:
          'bg-success-bg text-success-text border border-success-border motion-safe:group-hover:scale-105 group-hover:bg-success group-hover:text-on-success',
        activeTitle: 'text-text-primary font-extrabold',
        activeBadge: 'bg-success-bg text-success-text border-success-border',
        pulseDot: 'bg-success',
        glowBorder: 'bg-success',
      },
    },
    {
      key: 'libraries_profile_configuration',
      labelKey: 'COPY.NAV_LIBRARIES_PROFILE_CONFIGURATION',
      badge: 'Root Config',
      description: 'Identity & Security',
      href: SUPERADMIN_NAVIGATION_ROUTES.libraries_profile_configuration,
      icon: Sliders,
      theme: {
        activeCard:
          'border-border-focus bg-purple-bg shadow-card ring-1 ring-focus-ring',
        inactiveCard:
          'border-border bg-card hover:border-border-focus hover:bg-surface-hover hover:shadow-card',
        activeIconTile:
          'bg-primary text-on-primary shadow-card',
        inactiveIconTile:
          'bg-purple-bg text-purple-text border border-border motion-safe:group-hover:scale-105 group-hover:bg-primary group-hover:text-on-primary',
        activeTitle: 'text-text-primary font-extrabold',
        activeBadge: 'bg-purple-bg text-purple-text border-border-focus',
        pulseDot: 'bg-primary',
        glowBorder: 'bg-primary',
      },
    },
  ];

  return (
    <div className="w-full max-w-full min-w-0 px-0 sm:px-1 py-1">
      {/* ── Secondary Navigation: High-Impact Colorful Button Cards ── */}
      <nav
        aria-label={t('COPY.NAVIGATION_SECONDARY')}
        className="mb-6"
        data-testid="superadmin_libraries-secondary-navigation"
      >
        <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:gap-4 min-w-0" role="list">
          {routes.map((route) => {
            const active = pathname === route.href || pathname.startsWith(route.href + '/');
            const Icon = route.icon;
            const theme = route.theme;

            return (
              <li key={route.key} className="min-w-0">
                <Link
                  href={route.href}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-3.5 sm:p-4 motion-safe:transition-all motion-safe:duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring active:scale-[0.98] ${
                    active ? theme.activeCard : theme.inactiveCard
                  }`}
                  data-testid={`superadmin_libraries-secondary-link-${route.key}`}
                >
                  {/* Active Top Accent Line */}
                  {active && (
                    <div
                      className={`absolute top-0 inset-x-0 h-1 ${theme.glowBorder}`}
                    />
                  )}

                  {/* Top Bar: Icon Tile + Badge + Arrow */}
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl motion-safe:transition-all motion-safe:duration-200 ${
                          active ? theme.activeIconTile : theme.inactiveIconTile
                        }`}
                      >
                        <Icon size={18} />
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border ${
                          active
                            ? theme.activeBadge
                            : 'bg-surface text-text-secondary border-border'
                        }`}
                      >
                        {active && (
                          <span className={`h-1.5 w-1.5 rounded-full ${theme.pulseDot} motion-safe:animate-pulse`} />
                        )}
                        {route.badge}
                      </span>
                    </div>

                    <ArrowUpRight
                      size={16}
                      className={`motion-safe:transition-all motion-safe:duration-200 ${
                        active
                          ? 'text-text-primary opacity-90 translate-x-0.5 -translate-y-0.5'
                          : 'text-text-secondary opacity-40 group-hover:text-text-primary group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
                      }`}
                    />
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3
                      className={`text-sm sm:text-base font-bold tracking-tight motion-safe:transition-colors ${
                        active ? theme.activeTitle : 'text-text-primary'
                      }`}
                    >
                      {t(route.labelKey)}
                    </h3>
                    <p
                      className={`text-xs mt-0.5 motion-safe:transition-colors line-clamp-1 ${
                        active ? 'text-text-primary font-medium' : 'text-text-secondary group-hover:text-text-primary'
                      }`}
                    >
                      {route.description}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Main Content Area */}
      <div className="w-full max-w-full min-w-0">{children}</div>
    </div>
  );
}
