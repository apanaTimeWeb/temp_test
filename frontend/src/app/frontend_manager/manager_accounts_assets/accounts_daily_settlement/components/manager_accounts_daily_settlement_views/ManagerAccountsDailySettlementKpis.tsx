'use client';
// RESPONSIBILITY: Renders daily settlement KPI summary cards using semantic design tokens and optional pending/settled filter triggers.

import '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_styles/ManagerAccountsDailySettlementStyles.css';
import { displayValue } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementDisplayValue';
import { Coins, QrCode, Scale, TrendingDown } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAccountsDailySettlementKpisProps {
  totalCash: number;
  totalUpi: number;
  totalExp: number;
  netSurplus: number;
  dateScopeLabel: string;
  formatCurrency: (val: number) => string;
  labels: {
    cashCollected: string;
    upiCollected: string;
    expenses: string;
    net: string;
  };
  pendingCount?: number;
  settledCount?: number;
  activeStatusFilter?: string;
  onSelectStatusFilter?: (status: string) => void;
}

export function ManagerAccountsDailySettlementKpis({
  totalCash,
  totalUpi,
  totalExp,
  netSurplus,
  dateScopeLabel,
  formatCurrency,
  labels,
  pendingCount,
  settledCount,
  activeStatusFilter = 'all',
  onSelectStatusFilter,
}: ManagerAccountsDailySettlementKpisProps) {
  const tUi = useTranslations('manager.manager_daily_settlement.ui');

  const cards = [
    {
      key: 'cash',
      label: labels.cashCollected,
      value: formatCurrency(totalCash),
      desc: tUi('kpi_cash_desc'),
      bgClass: 'mds-kpi-emerald',
      borderClass: 'border-success',
      textClass: 'text-success-text',
      badgeClass: 'bg-success-bg text-success-text border-success',
      Icon: Coins,
      filterValue: 'settled',
      count: settledCount,
    },
    {
      key: 'upi',
      label: labels.upiCollected,
      value: formatCurrency(totalUpi),
      desc: tUi('kpi_upi_desc'),
      bgClass: 'mds-kpi-cyan',
      borderClass: 'border-info',
      textClass: 'text-info-text',
      badgeClass: 'bg-info-bg text-info-text border-info',
      Icon: QrCode,
      filterValue: undefined,
      count: undefined,
    },
    {
      key: 'expenses',
      label: labels.expenses,
      value: formatCurrency(totalExp),
      desc: tUi('kpi_expenses_desc'),
      bgClass: 'mds-kpi-rose',
      borderClass: 'border-danger',
      textClass: 'text-danger-text',
      badgeClass: 'bg-danger-bg text-danger-text border-danger',
      Icon: TrendingDown,
      filterValue: undefined,
      count: undefined,
    },
    {
      key: 'net',
      label: labels.net,
      value: formatCurrency(netSurplus),
      desc: tUi('kpi_net_desc'),
      bgClass: 'mds-kpi-amber',
      borderClass: 'border-warning',
      textClass: 'text-warning-text',
      badgeClass: 'bg-warning-bg text-warning-text border-warning',
      Icon: Scale,
      filterValue: 'pending',
      count: pendingCount,
    },
  ] as const;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.Icon;
        const isInteractive = Boolean(card.filterValue && onSelectStatusFilter);
        const isActive = Boolean(card.filterValue && activeStatusFilter === card.filterValue);

        const content = (
          <div className="relative z-10 w-full text-left">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-xs font-semibold uppercase tracking-wider ${card.textClass}`}>
                {card.label}
              </span>
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.badgeClass}`}
              >
                <Icon size={18} strokeWidth={2} aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className={`text-2xl font-bold tracking-tight font-mono ${card.textClass}`}>
                  {displayValue(card.value)}
                </div>
                <span
                  className={`text-xs font-semibold uppercase px-2 py-0.5 rounded-full border ${card.badgeClass}`}
                >
                  {typeof card.count === 'number' ? card.count : dateScopeLabel}
                </span>
              </div>
              <p className="mt-1 text-xs text-text-secondary">
                {card.desc} ({dateScopeLabel})
              </p>
            </div>
          </div>
        );

        if (isInteractive && card.filterValue && onSelectStatusFilter) {
          return (
            <button
              key={card.key}
              type="button"
              onClick={() =>
                onSelectStatusFilter(isActive ? 'all' : card.filterValue!)
              }
              aria-pressed={isActive}
              title={tUi('kpi_filter_hint')}
              className={`group relative overflow-hidden rounded-2xl border p-5 shadow-card flex flex-col justify-between min-h-28 motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${card.bgClass} ${
                isActive ? 'ring-2 ring-focus-ring border-border-focus' : card.borderClass
              }`}
            >
              {content}
            </button>
          );
        }

        return (
          <div
            key={card.key}
            className={`group relative overflow-hidden rounded-2xl border p-5 shadow-card flex flex-col justify-between min-h-28 ${card.bgClass} ${card.borderClass}`}
          >
            {content}
          </div>
        );
      })}
    </div>
  );
}
