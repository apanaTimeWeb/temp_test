'use client';

import { Clock, X } from 'lucide-react';
import { useId } from 'react';

export type ManagerDepositsTimeHorizon = 'all' | 'today' | 'this_week' | 'this_month' | 'custom';

export interface ManagerFinanceSecurityDepositsTimeHorizonBarProps {
  timeHorizon: ManagerDepositsTimeHorizon;
  onChangeTimeHorizon: (horizon: ManagerDepositsTimeHorizon) => void;
  customStartDate: string;
  onCustomStartDateChange: (date: string) => void;
  customEndDate: string;
  onCustomEndDateChange: (date: string) => void;
  activeCount: number;
  invalidRangeMessage?: string;
}

const timeHorizonOptions: Array<{ id: ManagerDepositsTimeHorizon; label: string }> = [
  { id: 'all', label: 'All Deposits' },
  { id: 'today', label: 'Today' },
  { id: 'this_week', label: 'This Week' },
  { id: 'this_month', label: 'This Month' },
  { id: 'custom', label: 'Custom Range' },
];

export default function ManagerFinanceSecurityDepositsTimeHorizonBar({
  timeHorizon,
  onChangeTimeHorizon,
  customStartDate,
  onCustomStartDateChange,
  customEndDate,
  onCustomEndDateChange,
  activeCount,
  invalidRangeMessage,
}: ManagerFinanceSecurityDepositsTimeHorizonBarProps) {
  const fromId = useId();
  const toId = useId();
  const errorId = useId();
  const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const isInvalidCustomRange =
    timeHorizon === 'custom' && Boolean(customStartDate && customEndDate && customStartDate > customEndDate);
  return (
    <div className="rounded-xl border border-border bg-card p-3 sm:p-4 shadow-sm space-y-2.5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Clock size={16} className="text-text-primary shrink-0" />
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
            Collection Date:
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-success-bg text-success-text border border-success">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            {activeCount} {activeCount === 1 ? 'Student Deposit' : 'Student Deposits'}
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
                className={`min-h-11 px-2.5 sm:px-3 py-1 text-xs font-medium rounded-lg motion-safe:transition-all focus-visible:ring-2 focus-visible:ring-focus-ring outline-none ${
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
              <label htmlFor={fromId} className="flex items-center gap-1 text-text-secondary">
                <span>From:</span>
                <input
                  id={fromId}
                  name="customStartDate"
                  type="date"
                  max={customEndDate || todayIst}
                  value={customStartDate}
                  aria-invalid={isInvalidCustomRange}
                  aria-describedby={isInvalidCustomRange ? errorId : undefined}
                  onChange={(e) => onCustomStartDateChange(e.target.value)}
                  className={`min-h-11 px-2 py-1 bg-input border rounded text-xs text-text-primary outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-focus-ring ${isInvalidCustomRange ? 'border-danger' : 'border-border'}`}
                />
              </label>
              <label htmlFor={toId} className="flex items-center gap-1 text-text-secondary">
                <span>To:</span>
                <input
                  id={toId}
                  name="customEndDate"
                  type="date"
                  min={customStartDate || undefined}
                  max={todayIst}
                  value={customEndDate}
                  aria-invalid={isInvalidCustomRange}
                  aria-describedby={isInvalidCustomRange ? errorId : undefined}
                  onChange={(e) => onCustomEndDateChange(e.target.value)}
                  className={`min-h-11 px-2 py-1 bg-input border rounded text-xs text-text-primary outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-focus-ring ${isInvalidCustomRange ? 'border-danger' : 'border-border'}`}
                />
              </label>
              {(customStartDate || customEndDate) && (
                <button
                  type="button"
                  onClick={() => {
                    onCustomStartDateChange('');
                    onCustomEndDateChange('');
                  }}
                  className="min-h-11 min-w-11 inline-flex items-center justify-center p-1 text-text-secondary hover:text-danger-text rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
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

      {isInvalidCustomRange && (
        <p id={errorId} role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
          {invalidRangeMessage ?? 'From date cannot be after To date.'}
        </p>
      )}
    </div>
  );
}
