'use client';

export interface RenewalDurationOption {
  months: number;
  label: string;
  discountPercent: number;
  badge?: string;
}

interface ManagerFinanceSubscriptionsRenewDurationSelectorProps {
  durations: RenewalDurationOption[];
  selectedMonths: number;
  onSelectMonths: (months: number) => void;
}

export function ManagerFinanceSubscriptionsRenewDurationSelector({
  durations,
  selectedMonths,
  onSelectMonths,
}: ManagerFinanceSubscriptionsRenewDurationSelectorProps) {
  return (
    <div>
      <label className="text-xs font-semibold text-primary-text block mb-1.5">
        Select Renewal Duration <span className="text-danger">*</span>
      </label>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {durations.map((dur) => {
          const isSelected = selectedMonths === dur.months;
          return (
            <button
              key={dur.months}
              type="button"
              onClick={() => onSelectMonths(dur.months)}
              className={`min-h-11 p-2.5 rounded-xl border text-center motion-safe:transition-all cursor-pointer relative ${
                isSelected
                  ? 'border-success bg-success-bg text-success font-bold ring-1 ring-success'
                  : 'border-border bg-card hover:border-primary text-text-secondary'
              }`}
            >
              {dur.badge && (
                <span className="absolute -top-2 right-1 px-1.5 py-0.5 rounded-full text-xs font-bold bg-warning text-on-primary">
                  {dur.badge}
                </span>
              )}
              <span className="text-sm block">{dur.label}</span>
              <span className="text-xs opacity-75 block">Valid for {dur.months * 30} days</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
