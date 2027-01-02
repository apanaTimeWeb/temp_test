'use client';

import { Calendar,X } from 'lucide-react';

export type ManagerFinanceTimeHorizon = 'all' | 'today' | 'this_week' | 'this_month' | 'custom';

export interface ManagerFinanceFinesPaymentsTimeHorizonBarProps {
  timeHorizon: ManagerFinanceTimeHorizon;
  onChangeTimeHorizon: (horizon: ManagerFinanceTimeHorizon) => void;
  customStartDate: string;
  onCustomStartDateChange: (date: string) => void;
  customEndDate: string;
  onCustomEndDateChange: (date: string) => void;
}

const timeHorizonOptions: Array<{ id: ManagerFinanceTimeHorizon; label: string }> = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'this_week', label: 'This Week' },
  { id: 'this_month', label: 'This Month' },
  { id: 'custom', label: 'Custom Range' },
];

export default function ManagerFinanceFinesPaymentsTimeHorizonBar({
  timeHorizon,
  onChangeTimeHorizon,
  customStartDate,
  onCustomStartDateChange,
  customEndDate,
  onCustomEndDateChange,
}: ManagerFinanceFinesPaymentsTimeHorizonBarProps) {
  const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return (
    <div className="rounded-xl border border-border bg-card p-3 sm:p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Calendar size={16} className="text-text-primary shrink-0" />
        <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
          Ledger Time Horizon:
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Segmented Time Horizon Pills */}
        <div className="inline-flex bg-surface-highlight p-1 rounded-xl border border-border flex-wrap">
          {timeHorizonOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeTimeHorizon(opt.id)}
              className={`min-h-11 px-3 py-2 text-xs font-medium rounded-lg motion-safe:transition-all ${
                timeHorizon === opt.id
                  ? 'bg-primary text-on-primary font-semibold shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Custom Date Range Picker */}
        {timeHorizon === 'custom' && (
          <div className="flex items-center gap-2 flex-wrap text-xs bg-surface-highlight p-1.5 rounded-lg border border-border">
            <label className="flex items-center gap-1 text-text-secondary">
              <span>From:</span>
              <input
                id="fines-custom-start-date"
                name="customStartDate"
                type="date"
                max={customEndDate || todayIst}
                value={customStartDate}
                onChange={(e) => onCustomStartDateChange(e.target.value)}
                className="min-h-11 px-2 py-1 bg-card border border-border rounded text-xs text-text-primary outline-none focus:border-primary"
              />
            </label>
            <label className="flex items-center gap-1 text-text-secondary">
              <span>To:</span>
              <input
                id="fines-custom-end-date"
                name="customEndDate"
                type="date"
                min={customStartDate || undefined}
                max={todayIst}
                value={customEndDate}
                onChange={(e) => onCustomEndDateChange(e.target.value)}
                className="min-h-11 px-2 py-1 bg-card border border-border rounded text-xs text-text-primary outline-none focus:border-primary"
              />
            </label>
            {(customStartDate || customEndDate) && (
              <button
                type="button"
                aria-label="Clear custom dates"
                onClick={() => {
                  onCustomStartDateChange('');
                  onCustomEndDateChange('');
                }}
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-text-secondary hover:text-danger cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                title="Clear custom dates"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

