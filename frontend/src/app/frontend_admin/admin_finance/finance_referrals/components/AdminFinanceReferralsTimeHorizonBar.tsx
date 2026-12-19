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
        <div className="flex items-center rounded-lg bg-surface-highlight p-1 border border-border">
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
              onClick={() => setTimeRange(item.id)}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold motion-safe:transition-colors ${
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
          <div className="flex items-center gap-1.5 text-xs">
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              aria-label="Start date"
              className="rounded-lg border border-border bg-input px-2.5 py-1 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-border-focus"
            />
            <span className="text-text-secondary">{t('RANGE_TO')}</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              aria-label="End date"
              className="rounded-lg border border-border bg-input px-2.5 py-1 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-border-focus"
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
