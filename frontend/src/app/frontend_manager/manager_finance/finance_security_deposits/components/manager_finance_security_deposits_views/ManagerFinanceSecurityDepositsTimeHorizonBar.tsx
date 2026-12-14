'use client';

import { Clock,X } from 'lucide-react';

export type ManagerDepositsTimeHorizon = 'all' | 'today' | 'this_week' | 'this_month' | 'custom';

export interface ManagerFinanceSecurityDepositsTimeHorizonBarProps {
  timeHorizon: ManagerDepositsTimeHorizon;
  onChangeTimeHorizon: (horizon: ManagerDepositsTimeHorizon) => void;
  customStartDate: string;
  onCustomStartDateChange: (date: string) => void;
  customEndDate: string;
  onCustomEndDateChange: (date: string) => void;
  activeCount: number;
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
}: ManagerFinanceSecurityDepositsTimeHorizonBarProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-3 sm:p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Clock size={16} className="text-text-primary shrink-0" />
        <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
          Collection Date:
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-success-bg text-success border border-success">
          <span className="w-1.5 h-1.5 rounded-full bg-success" />
          {activeCount} {activeCount === 1 ? 'Student Deposit' : 'Student Deposits'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Segmented Time Horizon Pills */}
        <div className="inline-flex bg-surface-muted p-1 rounded-xl border border-border flex-wrap gap-1">
          {timeHorizonOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeTimeHorizon(opt.id)}
              className={`min-h-8 px-2.5 sm:px-3 py-1 text-xs font-medium rounded-lg motion-safe:transition-all focus-visible:ring-2 focus-visible:ring-focus-ring outline-none ${
                timeHorizon === opt.id
                  ? 'bg-primary text-text-primary-foreground font-semibold shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Custom Date Range Picker */}
        {timeHorizon === 'custom' && (
          <div className="flex items-center gap-2 flex-wrap text-xs bg-surface-muted p-1.5 rounded-lg border border-border">
            <label className="flex items-center gap-1 text-text-secondary">
              <span>From:</span>
              <input maxLength={100}
                type="date"
                value={customStartDate}
                onChange={(e) => onCustomStartDateChange(e.target.value)}
                className="px-2 py-1 bg-card border border-border rounded text-xs text-text-primary outline-none focus:border-primary"
              />
            </label>
            <label className="flex items-center gap-1 text-text-secondary">
              <span>To:</span>
              <input maxLength={100}
                type="date"
                value={customEndDate}
                onChange={(e) => onCustomEndDateChange(e.target.value)}
                className="px-2 py-1 bg-card border border-border rounded text-xs text-text-primary outline-none focus:border-primary"
              />
            </label>
            {(customStartDate || customEndDate) && (
              <button
                type="button"
                onClick={() => {
                  onCustomStartDateChange('');
                  onCustomEndDateChange('');
                }}
                className="p-1 text-text-secondary hover:text-danger"
                title="Clear custom dates"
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
