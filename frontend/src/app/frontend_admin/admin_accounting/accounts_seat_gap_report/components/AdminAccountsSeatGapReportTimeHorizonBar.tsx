'use client';
// Responsibility: AdminAccountsSeatGapReportTimeHorizonBar component owned by accounts_seat_gap_report.

import { Calendar } from 'lucide-react';
import { useTranslations } from 'next-intl';

export type AdminAccountsSeatGapTimeHorizon = 'all' | 'today' | 'this_week' | 'this_month' | 'custom';

interface AdminAccountsSeatGapReportTimeHorizonBarProps {
  timeRange: AdminAccountsSeatGapTimeHorizon;
  setTimeRange: (range: AdminAccountsSeatGapTimeHorizon) => void;
  customStartDate: string;
  setCustomStartDate: (val: string) => void;
  customEndDate: string;
  setCustomEndDate: (val: string) => void;
  timeRangeLabel: string;
  count: number;
  isInvalidRange?: boolean;
}

export function AdminAccountsSeatGapReportTimeHorizonBar({
  timeRange,
  setTimeRange,
  customStartDate,
  setCustomStartDate,
  customEndDate,
  setCustomEndDate,
  timeRangeLabel,
  count,
  isInvalidRange = false,
}: AdminAccountsSeatGapReportTimeHorizonBarProps) {
  const t = useTranslations('ADMIN_ACCOUNTING.SEAT_GAP');

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-card">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary">
          <Calendar size={14} className="text-primary-text shrink-0" aria-hidden="true" />
          {t('PERIOD_LABEL')}
        </span>
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-surface-highlight p-1 border border-border">
          {(
            [
              { id: 'all', key: 'RANGE_ALL_TIME' },
              { id: 'today', key: 'RANGE_TODAY' },
              { id: 'this_week', key: 'RANGE_THIS_WEEK' },
              { id: 'this_month', key: 'RANGE_THIS_MONTH' },
              { id: 'custom', key: 'RANGE_CUSTOM_SHORT' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={timeRange === item.id}
              onClick={() => setTimeRange(item.id)}
              className={`inline-flex min-h-11 items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors ${
                timeRange === item.id
                  ? 'bg-primary text-on-primary shadow-card'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              {t(item.key)}
            </button>
          ))}
        </div>
        {timeRange === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <label htmlFor="seat-gap-custom-start" className="font-medium text-text-secondary">
                {t('START_DATE_ARIA')}
              </label>
              <input
                id="seat-gap-custom-start"
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                aria-label={t('START_DATE_ARIA')}
                aria-invalid={isInvalidRange || undefined}
                aria-describedby={isInvalidRange ? 'seat-gap-custom-range-error' : undefined}
                className={`min-h-11 rounded-lg border bg-input px-2.5 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${isInvalidRange ? 'border-danger' : 'border-border'}`}
              />
            </div>
            <span className="text-text-secondary">{t('RANGE_TO')}</span>
            <div className="flex items-center gap-1.5">
              <label htmlFor="seat-gap-custom-end" className="font-medium text-text-secondary">
                {t('END_DATE_ARIA')}
              </label>
              <input
                id="seat-gap-custom-end"
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                aria-label={t('END_DATE_ARIA')}
                aria-invalid={isInvalidRange || undefined}
                aria-describedby={isInvalidRange ? 'seat-gap-custom-range-error' : undefined}
                className={`min-h-11 rounded-lg border bg-input px-2.5 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${isInvalidRange ? 'border-danger' : 'border-border'}`}
              />
            </div>
            {(customStartDate || customEndDate) && (
              <button
                type="button"
                onClick={() => {
                  setCustomStartDate('');
                  setCustomEndDate('');
                  setTimeRange('all');
                }}
                className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                {typeof t.has === 'function' && t.has('CLEAR') ? t('CLEAR') : 'Clear'}
              </button>
            )}
            {isInvalidRange && (
              <p id="seat-gap-custom-range-error" role="alert" className="w-full text-xs font-medium text-danger-text">
                {t('DATE_ORDER_ERROR')}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
          {t('SCOPE_PREFIX')} {timeRangeLabel}
        </span>
        <span className="text-xs text-text-secondary">{t('GAP_SEATS_COUNT', { count })}</span>
      </div>
    </div>
  );
}

export default AdminAccountsSeatGapReportTimeHorizonBar;
