'use client';
// RESPONSIBILITY: Renders mobile (<768px) card-stack view for the multi-branch benchmarking leaderboard.
import type { BranchBenchmarkItem } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import { useTranslations } from 'next-intl';

export interface AdminDashboardBranchLeaderboardMobileCardsProps {
  items: Array<{ item: BranchBenchmarkItem; rank: number }>;
  periodLabel: string;
  formatRupees: (amount: number) => string;
}

/** Displays branch leaderboard rows as accessible stacked cards on mobile viewports. */
export function AdminDashboardBranchLeaderboardMobileCards({
  items,
  periodLabel,
  formatRupees,
}: AdminDashboardBranchLeaderboardMobileCardsProps) {
  const t = useTranslations('ADMIN_DASHBOARD');

  return (
    <div className="space-y-3 md:hidden" aria-label={t('LEADERBOARD_MOBILE_CARDS_ARIA')}>
      {items.map(({ item, rank }) => {
        const profitVal = item.profitDisplay ?? item.netProfitRupees;
        const isProfitPositive = profitVal > 0;
        return (
          <article key={item.id} className="rounded-xl border border-border bg-surface-highlight p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold text-text-primary break-words">#{rank} · {item.name}</p>
                <p className="text-xs text-text-secondary break-words">
                  {t('LEADERBOARD_COL_OCCUPANCY')}: {item.occupancyRate}% ({item.occupiedSeats}/{item.totalSeats} {t('LEADERBOARD_SEATS_UNIT')})
                </p>
              </div>
              <span className={`font-mono text-sm font-bold shrink-0 tabular-nums ${isProfitPositive ? 'text-success-text' : 'text-danger-text'}`}>
                {isProfitPositive ? `+${formatRupees(profitVal)}` : formatRupees(profitVal)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 border-t border-border pt-2 text-xs">
              <div className="min-w-0">
                <span className="text-text-secondary block break-words">{t('LEADERBOARD_COL_REVENUE_PERIOD', { period: periodLabel })}</span>
                <span className="font-mono font-semibold text-text-primary tabular-nums">{formatRupees(item.revenueDisplay ?? item.revenueMtdRupees)}</span>
              </div>
              <div className="text-end min-w-0">
                <span className="text-text-secondary block break-words">{t('LEADERBOARD_COL_EXPENSES_PERIOD', { period: periodLabel })}</span>
                <span className="font-mono font-semibold text-text-primary tabular-nums">{formatRupees(item.expensesDisplay ?? item.expensesMtdRupees)}</span>
              </div>
              <div className="min-w-0">
                <span className="text-text-secondary block break-words">{t('LEADERBOARD_COL_RENEWAL_PCT')}</span>
                <span className="font-mono font-semibold text-text-primary tabular-nums">{item.renewalRate}%</span>
              </div>
              <div className="text-end min-w-0">
                <span className="text-text-secondary block break-words">{t('LEADERBOARD_COL_BOTTLENECK_ALERT')}</span>
                <span className="font-medium text-warning-text break-words">{item.topBottleneck}</span>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
