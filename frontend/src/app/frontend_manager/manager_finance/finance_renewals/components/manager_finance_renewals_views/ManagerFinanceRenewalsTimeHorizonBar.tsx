'use client';

import { Clock, X } from 'lucide-react';
import { useId } from 'react';

export type ManagerRenewalsTimeHorizon = 'all' | 'today' | 'this_week' | 'this_month' | 'custom';

export interface ManagerFinanceRenewalsTimeHorizonBarProps {
  timeHorizon: ManagerRenewalsTimeHorizon;
  onChangeTimeHorizon: (horizon: ManagerRenewalsTimeHorizon) => void;
  customStartDate: string;
  onCustomStartDateChange: (date: string) => void;
  customEndDate: string;
  onCustomEndDateChange: (date: string) => void;
  activeCount: number;
}

const timeHorizonOptions: Array<{ id: ManagerRenewalsTimeHorizon; label: string }> = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Due Today' },
  { id: 'this_week', label: 'This Week (7 Days)' },
  { id: 'this_month', label: 'This Month (30 Days)' },
  { id: 'custom', label: 'Custom Range' },
];

export default function ManagerFinanceRenewalsTimeHorizonBar({
  timeHorizon,
  onChangeTimeHorizon,
  customStartDate,
  onCustomStartDateChange,
  customEndDate,
  onCustomEndDateChange,
  activeCount,
}: ManagerFinanceRenewalsTimeHorizonBarProps) {
  const startId = useId();
  const endId = useId();
  const errorId = useId();
  const isInvalidDateRange = Boolean(customStartDate && customEndDate && customStartDate > customEndDate);

  return (
    <div className="rounded-xl border border-border bg-card p-3 sm:p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Clock size={16} className="text-text-primary shrink-0" />
        <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
          Renewal Period:
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-success-bg text-success-text border border-success">
          <span className="w-1.5 h-1.5 rounded-full bg-success" />
          {activeCount} {activeCount === 1 ? 'Renewal Due' : 'Renewals Due'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Segmented Time Horizon Pills */}
        <div className="inline-flex bg-surface-highlight p-1 rounded-xl border border-border flex-wrap gap-1">
          {timeHorizonOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeTimeHorizon(opt.id)}
              className={`min-h-11 px-2.5 sm:px-3 py-2 text-xs font-medium rounded-lg motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 ${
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
            <label className="flex items-center gap-1 text-text-secondary" htmlFor={startId}>
              <span>From:</span>
              <input
                id={startId}
                name="customStartDate"
                type="date"
                max={customEndDate || undefined}
                value={customStartDate}
                aria-invalid={isInvalidDateRange}
                aria-describedby={isInvalidDateRange ? errorId : undefined}
                onChange={(e) => onCustomStartDateChange(e.target.value)}
                className={`min-h-11 px-2 py-1 bg-input border rounded text-xs text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${isInvalidDateRange ? 'border-danger' : 'border-border'}`}
              />
            </label>
            <label className="flex items-center gap-1 text-text-secondary" htmlFor={endId}>
              <span>To:</span>
              <input
                id={endId}
                name="customEndDate"
                type="date"
                min={customStartDate || undefined}
                value={customEndDate}
                aria-invalid={isInvalidDateRange}
                aria-describedby={isInvalidDateRange ? errorId : undefined}
                onChange={(e) => onCustomEndDateChange(e.target.value)}
                className={`min-h-11 px-2 py-1 bg-input border rounded text-xs text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${isInvalidDateRange ? 'border-danger' : 'border-border'}`}
              />
            </label>
            {isInvalidDateRange && (
              <span id={errorId} className="text-danger-text font-medium text-xs px-1" role="alert">
                Start date must be before or equal to end date
              </span>
            )}
            {(customStartDate || customEndDate) && (
              <button
                type="button"
                onClick={() => {
                  onCustomStartDateChange('');
                  onCustomEndDateChange('');
                }}
                className="min-h-11 min-w-11 inline-flex items-center justify-center p-1 text-text-secondary hover:text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded cursor-pointer"
                title="Clear custom dates"
                aria-label="Clear custom dates"
              >
                <X size={13} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
