'use client';
// RESPONSIBILITY: Renders denomination rows grid, reset button, and total physical cash footer.

import {
  DENOMINATIONS,
  formatInrRupees,
  type DenominationCounts,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDenominationHelpers';
import { Coins, RotateCcw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

interface ManagerAccountsDailySettlementDenominationGridProps {
  counts: DenominationCounts;
  totalPhysicalCash: number;
  onCountChange: (key: keyof DenominationCounts, value: string) => void;
  onReset: () => void;
}

export function ManagerAccountsDailySettlementDenominationGrid({
  counts,
  totalPhysicalCash,
  onCountChange,
  onReset,
}: ManagerAccountsDailySettlementDenominationGridProps) {
  const tUi = useTranslations('manager.manager_daily_settlement.ui');
  const locale = useLocale();
  const fmt = (val: number) => formatInrRupees(val, locale);

  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-surface-highlight border-b border-border">
        <span className="text-xs font-bold text-text-primary flex items-center gap-1.5">
          <Coins size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" />
          <span>{tUi('denom_denominations_heading')}</span>
        </span>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-11 items-center gap-1 px-2 text-xs text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-md"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('denom_reset_counts')}</span>
        </button>
      </div>

      <div className="divide-y divide-border">
        {DENOMINATIONS.map((d) => {
          const count = Number(counts?.[d.key] ?? 0);
          const inputId = `denom-input-${d.key}`;
          const labelText =
            d.key === 'coins'
              ? tUi('denom_coins_label', { a: fmt(5), b: fmt(2), c: fmt(1) })
              : tUi('denom_note_label', { amount: fmt(d.value) });
          const badgeText = d.key === 'coins' ? tUi('denom_coins_badge') : fmt(d.value);

          return (
            <div
              key={d.key}
              className="flex flex-wrap items-center justify-between px-4 py-2 hover:bg-surface-hover motion-safe:transition-colors gap-3"
            >
              <label htmlFor={inputId} className="flex items-center gap-3 min-w-36 cursor-pointer">
                <span className="min-w-12 px-2 h-9 rounded-lg bg-surface-highlight text-text-primary font-bold text-xs flex items-center justify-center border border-border">
                  {badgeText}
                </span>
                <span className="text-xs font-semibold text-text-primary">{labelText}</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-text-secondary font-mono" aria-hidden="true">×</span>
                <input
                  id={inputId}
                  name={`count_${d.key}`}
                  type="text"
                  inputMode="numeric"
                  value={count === 0 ? '' : String(count)}
                  onChange={(e) => onCountChange(d.key, e.target.value)}
                  placeholder="0"
                  className="min-h-11 w-24 px-3 py-1.5 text-center text-xs font-mono font-bold bg-input border border-border rounded-lg text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus"
                />
              </div>
              <div className="w-28 text-right font-mono font-bold text-xs text-text-primary">
                {`= ${fmt(count * d.value)}`}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between px-4 py-3 bg-surface-highlight border-t border-border font-bold text-xs">
        <span className="text-text-primary">{tUi('denom_total_physical')}</span>
        <span className="text-base text-success-text font-mono">{fmt(totalPhysicalCash)}</span>
      </div>
    </div>
  );
}
