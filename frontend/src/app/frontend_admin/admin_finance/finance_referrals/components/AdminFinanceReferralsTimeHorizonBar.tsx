'use client';
// Responsibility: AdminFinanceReferralsTimeHorizonBar component owned by admin_finance_referrals.

import { Calendar } from 'lucide-react';
import { useTranslations } from 'next-intl';

export type AdminFinanceReferralsTimeHorizon = 'all' | 'today' | 'this_week' | 'this_month' | 'custom';

interface AdminFinanceReferralsTimeHorizonBarProps {
  timeRange: AdminFinanceReferralsTimeHorizon;
  setTimeRange: (range: AdminFinanceReferralsTimeHorizon) => void;
  customStartDate: string;
  setCustomStartDate: (val: string) => void;
  customEndDate: string;
  setCustomEndDate: (val: string) => void;
  timeRangeLabel: string;
  activeCount: number;
}

export function AdminFinanceReferralsTimeHorizonBar({
  timeRange,
  setTimeRange,
  customStartDate,
  setCustomStartDate,
  customEndDate,
  setCustomEndDate,
  timeRangeLabel,
  activeCount,
}: AdminFinanceReferralsTimeHorizonBarProps) {
  const t = useTranslations('ADMIN_FINANCE_REFERRALS');

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-card">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary">
          <Calendar size={14} className="text-primary-text shrink-0" aria-hidden="true" />
          {t('PERIOD_LABEL')}
        </span>
        <div className="flex flex-wrap items-center rounded-lg bg-surface-highlight p-1 border border-border gap-1">
          {(
            [
              { id: 'all', label: t('RANGE_ALL_TIME') },
              { id: 'today', label: t('RANGE_TODAY') },
              { id: 'this_week', label: t('RANGE_THIS_WEEK') },
              { id: 'this_month', label: t('RANGE_THIS_MONTH') },
              { id: 'custom', label: t('RANGE_CUSTOM') },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={timeRange === item.id}
              onClick={() => setTimeRange(item.id)}
              className={`inline-flex min-h-11 items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer ${
                timeRange === item.id
                  ? 'bg-primary text-on-primary shadow-card'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        {timeRange === 'custom' && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <input id="adm-finance-referrals-time-horizon-bar-custom-start-date" name="adm-finance-referrals-time-horizon-bar-custom-start-date"
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              aria-label="Start date"
              className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            <span className="text-text-secondary">{t('RANGE_TO')}</span>
            <input id="adm-finance-referrals-time-horizon-bar-custom-end-date" name="adm-finance-referrals-time-horizon-bar-custom-end-date"
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              aria-label="End date"
              className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
          {t('SCOPE_LABEL', { range: timeRangeLabel })}
        </span>
        <span className="text-xs text-text-secondary">{t('ACTIVE_REFERRERS_COUNT', { count: activeCount })}</span>
      </div>
    </div>
  );
}

export default AdminFinanceReferralsTimeHorizonBar;
