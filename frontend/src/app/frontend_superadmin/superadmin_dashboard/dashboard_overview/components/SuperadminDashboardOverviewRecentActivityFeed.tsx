'use client';
/** Responsibility: Superadmin Dashboard Recent Activity Feed; displays recent chronological platform events with rich colored dots, timestamps, and links. */
import Link from 'next/link';
import { Clock, ExternalLink } from 'lucide-react';
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from "@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config";
import type { SuperadminDashboardRecentActivityFeedProps } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';
import { useTranslations } from 'next-intl';

function getDotStyle(cls: string) {
  if (cls.includes('success') || cls.includes('emerald')) {
    return 'bg-success shadow-card';
  }
  if (cls.includes('danger') || cls.includes('error') || cls.includes('rose')) {
    return 'bg-danger shadow-card';
  }
  if (cls.includes('warning') || cls.includes('amber')) {
    return 'bg-warning shadow-card';
  }
  if (cls.includes('info') || cls.includes('sky')) {
    return 'bg-info shadow-card';
  }
  if (cls.includes('purple')) {
    return 'bg-purple-text shadow-card';
  }
  return 'bg-primary shadow-card';
}

/**
 * Performs the superadmin dashboard overview recent activity feed operation within dashboard overview.
 */
export default function SuperadminDashboardOverviewRecentActivityFeed({ items }: SuperadminDashboardRecentActivityFeedProps) {
  const t = useTranslations('SUPERADMIN_DASHBOARD');

  return (
    <section className="rounded-2xl border border-border bg-card shadow-card overflow-hidden mt-6" aria-labelledby="superadmin-recent-activity-title">
      {/* Feed Header */}
      <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-primary-subtle border border-border">
            <Clock size={18} className="text-primary-text" />
          </div>
          <div>
            <h2 id="superadmin-recent-activity-title" className="text-base sm:text-lg font-bold text-text-primary">
              {t("COPY.RECENT_PLATFORM_ACTIVITY")}
            </h2>
            <p className="text-xs text-text-secondary">Live system audit events & notifications</p>
          </div>
        </div>

        <Link
          href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.AUDIT_LOGS}
          className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-primary-subtle text-xs font-semibold text-primary-text hover:text-on-primary hover:bg-primary motion-safe:transition-all shadow-sm motion-safe:active:scale-95 cursor-pointer"
          data-testid="superadmin-dashboard-recent-activity-view-all"
        >
          <span>{t("COPY.VIEW_ALL_LOGS")}</span>
          <ExternalLink size={13} />
        </Link>
      </div>

      {/* Activity List */}
      <div className="p-2 sm:p-3 divide-y divide-border">
        {items.length === 0 ? (
          <div className="p-6 text-center text-xs text-text-secondary">
            No platform activity events recorded yet.
          </div>
        ) : items.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            className="block p-3.5 sm:p-4 rounded-xl hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-200 group"
            data-testid="superadmin-dashboard-dashboard_overview-link-2"
          >
            <div className="flex items-center justify-between gap-3 sm:gap-4 flex-wrap sm:flex-nowrap">
              <div className="flex items-center gap-3.5 min-w-0">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${getDotStyle(item.dotCls)}`} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-text-primary group-hover:text-primary-text motion-safe:transition-colors truncate">
                    {item.titleKey ? t(item.titleKey) : item.title}
                  </p>
                  <p className="text-xs text-text-secondary truncate">
                    {item.descriptionKey ? t(item.descriptionKey) : item.description}
                  </p>
                </div>
              </div>

              <span className="text-xs font-medium text-text-secondary bg-surface px-2.5 py-1 rounded-md border border-border shrink-0 self-start sm:self-center">
                {item.timeLabelKey ? t(item.timeLabelKey) : item.timeLabel}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
