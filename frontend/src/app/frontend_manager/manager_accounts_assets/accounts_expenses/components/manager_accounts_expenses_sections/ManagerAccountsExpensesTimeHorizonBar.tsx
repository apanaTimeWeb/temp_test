'use client';
// RESPONSIBILITY: Segmented time horizon filter bar with custom date range validation.
import type { ManagerExpensesTimeHorizon } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';
import { Calendar, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAccountsExpensesTimeHorizonBarProps {
  timeHorizon: ManagerExpensesTimeHorizon;
  setTimeHorizon: (val: ManagerExpensesTimeHorizon) => void;
  timeHorizonOptions: Array<{ id: ManagerExpensesTimeHorizon; label: string }>;
  customStartDate: string;
  setCustomStartDate: (val: string) => void;
  customEndDate: string;
  setCustomEndDate: (val: string) => void;
}

const HORIZON_ACTIVE_CLASSES: Record<ManagerExpensesTimeHorizon, string> = {
  all: 'bg-primary border-primary text-on-primary',
  today: 'bg-success border-success text-on-success',
  this_week: 'bg-info border-info text-on-info',
  this_month: 'bg-warning border-warning text-on-warning',
  custom: 'bg-purple-bg border-purple-text text-purple-text',
};

export function ManagerAccountsExpensesTimeHorizonBar({
  timeHorizon,
  setTimeHorizon,
  timeHorizonOptions,
  customStartDate,
  setCustomStartDate,
  customEndDate,
  setCustomEndDate,
}: ManagerAccountsExpensesTimeHorizonBarProps) {
  const tUi = useTranslations('manager.manager_expenses.ui');
  const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const invalidDateRange = Boolean(customStartDate && customEndDate && customEndDate < customStartDate);

  return (
    <div className="rounded-2xl border border-border bg-card p-3.5 sm:p-4 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
      <div className="flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-lg bg-primary-subtle text-primary-text border border-border flex items-center justify-center shrink-0">
          <Calendar size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary block">
            {tUi('time_horizon_title')}
          </span>
          <span className="text-xs text-text-secondary">{tUi('time_horizon_subtitle')}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div
          className="flex items-center gap-1.5 p-1 rounded-xl bg-surface-highlight border border-border overflow-x-auto w-full sm:w-auto"
          role="group"
          aria-label={tUi('time_horizon_title')}
        >
          {timeHorizonOptions.map((opt) => {
            const isActive = timeHorizon === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setTimeHorizon(opt.id)}
                className={`min-h-11 px-3.5 py-2 text-xs rounded-lg font-semibold whitespace-nowrap motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isActive
                    ? `${HORIZON_ACTIVE_CLASSES[opt.id]} border font-bold`
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {timeHorizon === 'custom' && (
          <div className="flex items-center gap-2 flex-wrap text-xs bg-surface-highlight p-2 rounded-xl border border-warning w-full sm:w-auto">
            <label className="flex items-center gap-1.5 text-text-secondary">
              <Calendar size={18} strokeWidth={2} className="text-warning-text shrink-0" aria-hidden="true" />
              <span>{tUi('date_from')}</span>
              <input
                id="expense-custom-start-date"
                name="customStartDate"
                type="date"
                max={customEndDate || todayIst}
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="min-h-11 px-2.5 py-1.5 bg-input border border-border rounded-lg text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              />
            </label>
            <label className="flex items-center gap-1.5 text-text-secondary">
              <span>{tUi('date_to')}</span>
              <input
                id="expense-custom-end-date"
                name="customEndDate"
                type="date"
                min={customStartDate || undefined}
                max={todayIst}
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="min-h-11 px-2.5 py-1.5 bg-input border border-border rounded-lg text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              />
            </label>
            {(customStartDate || customEndDate) && (
              <button
                type="button"
                onClick={() => {
                  setCustomStartDate('');
                  setCustomEndDate('');
                }}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-text-secondary hover:text-danger-text hover:bg-danger-bg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                aria-label={tUi('clear_custom_dates')}
                title={tUi('clear_custom_dates')}
              >
                <X size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
            {invalidDateRange && (
              <p className="text-xs text-danger-text font-medium w-full" role="alert">
                {tUi('invalid_custom_date_range')}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ManagerAccountsExpensesTimeHorizonBar;
