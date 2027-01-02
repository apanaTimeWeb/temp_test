'use client';
import type { ManagerCrmTimeHorizon } from '@/app/frontend_manager/manager_members/members_enquiries/hooks/useManagerMembersEnquiriesEnquiries';
import { formatEnquiriesIstIsoDate } from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesFormatting';
import { Calendar,X } from 'lucide-react';

interface ManagerMembersEnquiriesTimeHorizonBarProps {
  timeHorizon: ManagerCrmTimeHorizon;
  setTimeHorizon: (val: ManagerCrmTimeHorizon) => void;
  timeHorizonOptions: Array<{ id: ManagerCrmTimeHorizon; label: string }>;
  customStartDate: string;
  setCustomStartDate: (val: string) => void;
  customEndDate: string;
  setCustomEndDate: (val: string) => void;
}

export function ManagerMembersEnquiriesTimeHorizonBar({
  timeHorizon,
  setTimeHorizon,
  timeHorizonOptions,
  customStartDate,
  setCustomStartDate,
  customEndDate,
  setCustomEndDate,
}: ManagerMembersEnquiriesTimeHorizonBarProps) {
  const todayIst = formatEnquiriesIstIsoDate();
  return (
    <div className="menq-surface-card w-full max-w-full min-w-0 rounded-2xl border p-3.5 sm:p-4 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Calendar size={16} className="text-primary-text shrink-0" />
        <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
          Pipeline Time Horizon:
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
        {/* Segmented Time Horizon Pills */}
        <div className="menq-inset-bar inline-flex flex-wrap p-1 rounded-xl border gap-1 w-full sm:w-auto">
          {timeHorizonOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTimeHorizon(opt.id)}
              className={`min-h-8 flex-1 sm:flex-initial text-center px-2.5 sm:px-3 py-1 text-xs font-semibold rounded-lg motion-safe:transition-all cursor-pointer whitespace-nowrap ${
                timeHorizon === opt.id
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-text-secondary hover:text-primary-text hover:bg-primary-subtle'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Inline Custom Date Inputs if Custom Range is active */}
        {timeHorizon === 'custom' && (
          <div className="flex flex-col gap-1">
            <div className="menq-inset-bar flex items-center gap-2 flex-wrap text-xs p-1.5 rounded-xl border">
              <label className="flex items-center gap-1.5 text-text-secondary">
                <span className="text-xs font-medium text-text-secondary">From:</span>
                <input
                  id="membersenquiriestimehorizonbar_input_1_1"
                  name="input_1_1"
                  maxLength={100}
                  type="date"
                  value={customStartDate}
                  max={customEndDate && customEndDate < todayIst ? customEndDate : todayIst}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="menq-date-input px-2 py-1 border rounded-lg text-xs text-primary-text outline-none focus:border-primary"
                />
              </label>
              <label className="flex items-center gap-1.5 text-text-secondary">
                <span className="text-xs font-medium text-text-secondary">To:</span>
                <input
                  id="membersenquiriestimehorizonbar_input_2_2"
                  name="input_2_2"
                  maxLength={100}
                  type="date"
                  value={customEndDate}
                  min={customStartDate || undefined}
                  max={todayIst}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="menq-date-input px-2 py-1 border rounded-lg text-xs text-primary-text outline-none focus:border-primary"
                />
              </label>
              {(customStartDate || customEndDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomStartDate('');
                    setCustomEndDate('');
                  }}
                  className="p-1 text-text-secondary hover:text-danger-text motion-safe:transition-colors"
                  title="Clear custom dates"
                >
                  <X size={13} />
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
