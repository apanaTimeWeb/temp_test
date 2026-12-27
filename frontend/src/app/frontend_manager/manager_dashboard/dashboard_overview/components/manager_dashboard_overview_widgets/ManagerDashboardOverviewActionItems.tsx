'use client';
// RESPONSIBILITY: Render actionable operational workflow items from live dashboard data with localized labels and deep links.

import { ManagerDashboardOverviewEmptyState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewEmptyState';
import type { ManagerDashboardOverviewActionItemsProps } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewComponentTypes';
import { displayValue } from '@/lib/display_value';
import { ChevronRight, CreditCard, PhoneCall, RefreshCw, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

export function ManagerDashboardOverviewActionItems({
  items,
  timeRangeLabel,
}: ManagerDashboardOverviewActionItemsProps) {
  const tManagerUi = useTranslations('manager.manager_dashboard.ui');

  const localizeKnownTitle = (title: string) => {
    switch (title) {
      case 'Fees due today':
        return tManagerUi('dashboard_action_fees_due_today');
      case 'Renewals due':
        return tManagerUi('dashboard_action_renewals_due');
      case 'New enquiries':
        return tManagerUi('dashboard_action_new_enquiries');
      case 'Payment promises':
        return tManagerUi('dashboard_action_payment_promises');
      default:
        return title;
    }
  };

  const getItemMetadata = (title: string) => {
    switch (title) {
      case 'Fees due today':
        return {
          icon: CreditCard,
          theme: 'bg-danger-bg text-danger-text border-border',
          badgeTheme: 'bg-danger-bg text-danger-text border-border',
          desc: tManagerUi('action_desc_fees_due'),
          priority: tManagerUi('action_priority_urgent'),
        };
      case 'Renewals due':
        return {
          icon: RefreshCw,
          theme: 'bg-warning-bg text-warning-text border-border',
          badgeTheme: 'bg-warning-bg text-warning-text border-border',
          desc: tManagerUi('action_desc_renewals'),
          priority: tManagerUi('action_priority_expiring'),
        };
      case 'New enquiries':
        return {
          icon: PhoneCall,
          theme: 'bg-info-bg text-info-text border-border',
          badgeTheme: 'bg-info-bg text-info-text border-border',
          desc: tManagerUi('action_desc_enquiries'),
          priority: tManagerUi('action_priority_follow_up'),
        };
      case 'Payment promises':
        return {
          icon: CreditCard,
          theme: 'bg-warning-bg text-warning-text border-border',
          badgeTheme: 'bg-warning-bg text-warning-text border-border',
          desc: tManagerUi('action_desc_payment_promises'),
          priority: tManagerUi('action_priority_follow_up'),
        };
      default:
        return {
          icon: Zap,
          theme: 'bg-primary-subtle text-primary-text border-border',
          badgeTheme: 'bg-primary-subtle text-primary-text border-border',
          desc: tManagerUi('action_desc_default'),
          priority: tManagerUi('action_priority_pending'),
        };
    }
  };

  return (
    <section
      className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:duration-base flex flex-col justify-between h-full"
      aria-labelledby="manager-dashboard-action-items-heading"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-warning-bg border border-border text-warning-text flex items-center justify-center font-bold">
              <Zap size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="manager-dashboard-action-items-heading" className="text-section-title font-bold text-text-primary">
                  {tManagerUi('my_action_items')}
                </h2>
                {timeRangeLabel && (
                  <span className="text-badge font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-surface-highlight text-primary-text border border-border">
                    {timeRangeLabel}
                  </span>
                )}
              </div>
              <p className="text-caption text-text-secondary">{tManagerUi('action_items_subtitle')}</p>
            </div>
          </div>
          {items.length > 0 && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-badge font-semibold bg-warning-bg text-warning-text border border-border">
              {items.reduce((sum, item) => sum + (Number.parseInt(item.count, 10) || 0), 0)}
            </span>
          )}
        </div>

        {items.length === 0 ? (
          <ManagerDashboardOverviewEmptyState
            className="py-6 text-center text-caption text-text-secondary"
            testId="manager-dashboard-action-items-empty"
          >
            {tManagerUi('no_action_items_pending')}
          </ManagerDashboardOverviewEmptyState>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const meta = getItemMetadata(item.title);
              const ItemIcon = meta.icon;
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group flex items-center justify-between gap-3 p-3.5 rounded-lg border border-border bg-surface-highlight hover:border-primary hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-md border flex items-center justify-center shrink-0 ${meta.theme}`}>
                      <ItemIcon size={18} strokeWidth={2} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-caption font-bold text-text-primary truncate">
                          {localizeKnownTitle(item.title)}
                        </span>
                        <span className={`text-badge font-semibold px-1.5 py-0.5 rounded border ${meta.badgeTheme}`}>
                          {meta.priority}
                        </span>
                      </div>
                      <p className="text-badge text-text-secondary truncate">{meta.desc}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={item.countClass}>{displayValue(item.count)}</span>
                    <ChevronRight size={18} strokeWidth={2} className="text-text-secondary group-hover:text-primary-text" aria-hidden="true" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
