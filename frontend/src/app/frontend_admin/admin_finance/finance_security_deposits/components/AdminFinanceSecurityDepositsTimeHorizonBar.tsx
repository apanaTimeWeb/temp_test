'use client';

import type { AdminDepositsTimeHorizon } from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface AdminFinanceSecurityDepositsTimeHorizonBarProps {
  timeHorizon: AdminDepositsTimeHorizon;
  onChangeTimeHorizon: (val: AdminDepositsTimeHorizon) => void;
  customStartDate: string;
  onCustomStartDateChange: (val: string) => void;
  customEndDate: string;
  onCustomEndDateChange: (val: string) => void;
  activeCount: number;
}

export function AdminFinanceSecurityDepositsTimeHorizonBar({
  timeHorizon,
  onChangeTimeHorizon,
  customStartDate,
  onCustomStartDateChange,
  customEndDate,
  onCustomEndDateChange,
  activeCount,
}: AdminFinanceSecurityDepositsTimeHorizonBarProps) {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');
  const tl = (k: string, f: string, v?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(k) ? t(k, v) : f);
  const options: { id: AdminDepositsTimeHorizon; label: string }[] = [
    { id: 'all', label: tl('RANGE_ALL_TIME', 'All Time') },
    { id: 'today', label: tl('RANGE_TODAY', 'Today') },
    { id: 'this_week', label: tl('RANGE_THIS_WEEK', 'This Week') },
    { id: 'this_month', label: tl('RANGE_THIS_MONTH', 'This Month') },
    { id: 'custom', label: tl('RANGE_CUSTOM', 'Custom Range') },
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border shadow-card text-xs">
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-text-secondary font-semibold flex items-center gap-1 me-1">
          <Clock size={13} className="text-primary-text" aria-hidden="true" />
          <span>{tl('HORIZON_LABEL', 'Horizon:')}</span>
        </span>
        <div className="flex flex-wrap gap-1 rounded-xl bg-surface-highlight p-1 border border-border">
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={timeHorizon === opt.id}
              onClick={() => onChangeTimeHorizon(opt.id)}
              className={`min-h-11 px-3 py-1.5 rounded-lg font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer ${
                timeHorizon === opt.id
                  ? 'bg-primary text-on-primary shadow-card'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {timeHorizon === 'custom' && (
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-text-secondary text-xs">{tl('RANGE_FROM', 'From:')}</span>
            <input id="adm-finance-security-deposits-time-horizon-custom-start-date" name="adm-finance-security-deposits-time-horizon-custom-start-date"
              type="date"
              aria-label={tl('START_DATE_ARIA', 'Start date')}
              value={customStartDate}
              onChange={(e) => onCustomStartDateChange(e.target.value)}
              className="min-h-11 p-1.5 text-xs rounded-lg border border-border bg-input text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-text-secondary text-xs">{tl('RANGE_TO', 'To:')}</span>
            <input id="adm-finance-security-deposits-time-horizon-custom-end-date" name="adm-finance-security-deposits-time-horizon-custom-end-date"
              type="date"
              aria-label={tl('END_DATE_ARIA', 'End date')}
              value={customEndDate}
              onChange={(e) => onCustomEndDateChange(e.target.value)}
              className="min-h-11 p-1.5 text-xs rounded-lg border border-border bg-input text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
        </div>
      )}

      <div className="text-text-secondary tabular-nums">
        {tl('SHOWING_RECORDS', `Showing ${activeCount} deposit records`, { count: activeCount })}
      </div>
    </div>
  );
}
export default AdminFinanceSecurityDepositsTimeHorizonBar;
