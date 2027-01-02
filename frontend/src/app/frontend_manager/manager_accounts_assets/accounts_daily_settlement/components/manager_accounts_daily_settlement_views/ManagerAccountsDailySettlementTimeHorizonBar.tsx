'use client';
// RESPONSIBILITY: Renders date horizon preset pills and custom settlement date input with semantic tokens and localized copy.

import type { ManagerDailySettlementTimeHorizon } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { Calendar } from 'lucide-react';
import { useTranslations } from 'next-intl';

export type { ManagerDailySettlementTimeHorizon };

export interface ManagerAccountsDailySettlementTimeHorizonBarProps {
  timeHorizon: ManagerDailySettlementTimeHorizon;
  onChangeTimeHorizon: (horizon: ManagerDailySettlementTimeHorizon) => void;
  settlementDate: string;
  onSettlementDateChange: (date: string) => void;
  sampleDateLabel: string;
}

export function ManagerAccountsDailySettlementTimeHorizonBar({
  timeHorizon,
  onChangeTimeHorizon,
  settlementDate,
  onSettlementDateChange,
  sampleDateLabel,
}: ManagerAccountsDailySettlementTimeHorizonBarProps) {
  const tUi = useTranslations('manager.manager_daily_settlement.ui');
  const isCustomActive = timeHorizon === 'custom';
  const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

  const horizonOptions: Array<{
    id: ManagerDailySettlementTimeHorizon;
    label: string;
    activeClass: string;
  }> = [
    { id: 'all', label: tUi('horizon_all'), activeClass: 'bg-primary border-primary text-on-primary shadow-card' },
    { id: 'today', label: tUi('horizon_today'), activeClass: 'bg-success border-success text-on-success shadow-card' },
    { id: 'yesterday', label: tUi('horizon_yesterday'), activeClass: 'bg-info border-info text-on-info shadow-card' },
    { id: 'this_week', label: tUi('horizon_this_week'), activeClass: 'bg-warning border-warning text-on-warning shadow-card' },
    { id: 'this_month', label: tUi('horizon_this_month'), activeClass: 'bg-purple-bg border-purple-text text-purple-text shadow-card' },
  ];

  const activeLabel =
    timeHorizon === 'custom'
      ? settlementDate
      : horizonOptions.find((h) => h.id === timeHorizon)?.label || tUi('horizon_all');

  return (
    <div className="rounded-2xl border border-border bg-card p-3.5 sm:p-4 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 print:hidden">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-primary text-on-primary border border-primary flex items-center justify-center shrink-0">
          <Calendar size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary block">
            {tUi('settlement_audit_date')}
          </span>
          <span className="text-xs font-medium text-text-secondary">
            {tUi('filtering_drawer_logs_for')}{' '}
            <strong className="text-text-primary">{activeLabel}</strong>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-surface-highlight border border-border overflow-x-auto max-w-full">
          {horizonOptions.map((opt) => {
            const isActive = timeHorizon === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTimeHorizon(opt.id)}
                aria-pressed={isActive}
                className={`min-h-11 px-3 py-1.5 text-xs rounded-lg font-semibold whitespace-nowrap motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                  isActive
                    ? `${opt.activeClass} border shadow-card font-bold`
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div
          className={`flex items-center gap-1.5 p-1 rounded-xl border motion-safe:transition-colors ${
            isCustomActive ? 'bg-warning-bg border-warning shadow-card' : 'bg-surface-highlight border-border'
          }`}
        >
          <Calendar
            size={18}
            strokeWidth={2}
            aria-hidden="true"
            className={isCustomActive ? 'text-warning-text ms-1.5 shrink-0' : 'text-text-secondary ms-1.5 shrink-0'}
          />
          <input
            id="settlement-custom-date"
            name="settlementDate"
            type="date"
            max={todayIst}
            className="min-h-11 px-2 py-1 bg-input border border-border rounded-lg text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus cursor-pointer"
            value={settlementDate}
            onChange={(e) => {
              onSettlementDateChange(e.target.value);
              onChangeTimeHorizon('custom');
            }}
            aria-label={sampleDateLabel}
          />
        </div>
      </div>
    </div>
  );
}

export default ManagerAccountsDailySettlementTimeHorizonBar;
