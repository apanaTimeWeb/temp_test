'use client';

import { formatReferralIstIsoDate } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusFormatting';
import { CalendarRange,X } from 'lucide-react';

export type ManagerReferralTimeHorizon = 'all' | 'today' | 'this_week' | 'this_month' | 'custom';

export interface ManagerMembersReferralBonusTimeHorizonBarProps {
  timeHorizon: ManagerReferralTimeHorizon;
  onChangeTimeHorizon: (horizon: ManagerReferralTimeHorizon) => void;
  customStartDate: string;
  onCustomStartDateChange: (date: string) => void;
  customEndDate: string;
  onCustomEndDateChange: (date: string) => void;
  activeCount?: number;
}

const timeHorizonOptions: Array<{ id: ManagerReferralTimeHorizon; label: string }> = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'this_week', label: 'This Week' },
  { id: 'this_month', label: 'This Month' },
  { id: 'custom', label: 'Custom Range' },
];

export function ManagerMembersReferralBonusTimeHorizonBar({
  timeHorizon,
  onChangeTimeHorizon,
  customStartDate,
  onCustomStartDateChange,
  customEndDate,
  onCustomEndDateChange,
}: ManagerMembersReferralBonusTimeHorizonBarProps) {
  const todayIst = formatReferralIstIsoDate();
  return (
    <div className="rounded-xl border border-border bg-card p-3 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
      <div className="flex items-center gap-2">
        <CalendarRange size={16} className="text-primary-text shrink-0" />
        <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
          Filter by Date:
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex bg-surface-highlight p-1 rounded-xl border border-border flex-wrap gap-1">
          {timeHorizonOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeTimeHorizon(opt.id)}
              className={`min-h-11 px-3 py-1 text-xs font-medium rounded-lg motion-safe:transition-all ${timeHorizon === opt.id
                ? 'bg-primary text-on-primary font-semibold shadow-sm'
                : 'text-text-secondary hover:text-primary-text'
                }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {timeHorizon === 'custom' && (
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 flex-wrap text-xs bg-surface-highlight p-1.5 rounded-lg border border-border">
              <label htmlFor="referral-custom-from" className="flex items-center gap-1 text-text-secondary">
                <span>From:</span>
                <input
                  id="referral-custom-from"
                  name="customStartDate"
                  type="date"
                  value={customStartDate}
                  max={customEndDate && customEndDate < todayIst ? customEndDate : todayIst}
                  onChange={(e) => onCustomStartDateChange(e.target.value)}
                  className="min-h-11 px-2 py-1 bg-card border border-border rounded text-xs text-primary-text outline-none focus:border-primary"
                />
              </label>
              <label htmlFor="referral-custom-to" className="flex items-center gap-1 text-text-secondary">
                <span>To:</span>
                <input
                  id="referral-custom-to"
                  name="customEndDate"
                  type="date"
                  value={customEndDate}
                  min={customStartDate || undefined}
                  max={todayIst}
                  onChange={(e) => onCustomEndDateChange(e.target.value)}
                  className="min-h-11 px-2 py-1 bg-card border border-border rounded text-xs text-primary-text outline-none focus:border-primary"
                />
              </label>
              {(customStartDate || customEndDate) && (
                <button
                  type="button"
                  onClick={() => {
                    onCustomStartDateChange('');
                    onCustomEndDateChange('');
                  }}
                  className="min-h-11 min-w-11 flex items-center justify-center p-1 text-danger-text hover:opacity-80 motion-safe:transition-opacity"
                  title="Clear custom dates"
                  aria-label="Clear custom dates"
                >
                  <X size={14} className="text-danger-text shrink-0" />
                </button>
              )}
            </div>
            {customStartDate && customEndDate && customStartDate > customEndDate && (
              <p className="text-xs text-danger-text font-medium" role="alert">
                Start date cannot be after end date.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
export default ManagerMembersReferralBonusTimeHorizonBar;
