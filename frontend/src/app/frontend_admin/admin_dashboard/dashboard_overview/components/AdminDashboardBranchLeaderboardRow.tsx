'use client';
// RESPONSIBILITY: Renders a single branch benchmarking row in the desktop leaderboard table with accessible occupancy meter.
import type { AdminDashboardBranchLeaderboardRowProps } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import { ShieldAlert } from 'lucide-react';
import { displayValue } from '@/lib/display_value';
import { useTranslations } from 'next-intl';

/**
 * Displays one branch row including rank badge, manager metadata, native accessible
 * occupancy progress bar, currency-formatted financials, active-member share, and bottleneck alert.
 */
export function AdminDashboardBranchLeaderboardRow({
  item,
  rank,
  formatAmount,
}: AdminDashboardBranchLeaderboardRowProps) {
  const t = useTranslations('ADMIN_DASHBOARD');
  const currentProfit = item.profitMinor;
  const isProfitPositive = currentProfit > 0;
  const clampedOccupancy = Math.min(100, Math.max(0, Math.round(item.occupancyRate)));
  const progressAccentClass =
    item.occupancyRate >= 80
      ? 'accent-success'
      : item.occupancyRate >= 60
        ? 'accent-warning'
        : 'accent-danger';

  return (
    <tr className="group hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast">
      {/* Rank Badge */}
      <td className="px-2 py-3 lg:px-3.5 text-center whitespace-nowrap">
        {rank === 1 && (
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-warning-bg text-warning-text border border-warning text-xs font-bold shadow-card">
            1
          </span>
        )}
        {rank === 2 && (
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-surface-highlight text-text-primary border border-border text-xs font-bold">
            2
          </span>
        )}
        {rank === 3 && (
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary-subtle text-primary-text border border-border-focus text-xs font-bold">
            3
          </span>
        )}
        {rank > 3 && (
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-surface-highlight text-text-secondary text-xs font-medium">
            {rank}
          </span>
        )}
      </td>

      {/* Branch & Manager */}
      <td className="px-2.5 py-3 lg:px-3.5 min-w-36 max-w-52">
        <p className="font-bold text-text-primary text-xs sm:text-sm break-words">{item.name}</p>
        <p className="text-xs text-text-secondary mt-0.5 break-words">
          {item.city} · {t('LEADERBOARD_MGR_LABEL')}{' '}
          <span className="font-medium text-text-primary">{item.managerName}</span>
        </p>
      </td>

      {/* Capacity & Accessible Occupancy Meter */}
      <td className="px-2.5 py-3 lg:px-3.5 whitespace-nowrap min-w-32 lg:min-w-40">
        <div className="flex items-center justify-between text-xs mb-1 gap-2">
          <span className="font-medium text-text-secondary">
            {item.occupiedSeats}/{item.totalSeats} {t('LEADERBOARD_SEATS_UNIT')}
          </span>
          <span
            className={`font-bold tabular-nums ${
              item.occupancyRate >= 80
                ? 'text-success-text'
                : item.occupancyRate >= 60
                  ? 'text-warning-text'
                  : 'text-danger-text'
            }`}
          >
            {item.occupancyRate}%
          </span>
        </div>
        <progress
          value={clampedOccupancy}
          max={100}
          aria-label={t('OCCUPANCY_PROGRESS_ARIA', { name: item.name, percent: clampedOccupancy })}
          className={`block h-2 w-full overflow-hidden rounded-full bg-surface-highlight ${progressAccentClass}`}
        />
      </td>

      {/* Revenue */}
      <td className="px-2.5 py-3 lg:px-3.5 text-end font-mono font-semibold text-text-primary whitespace-nowrap tabular-nums">
        {formatAmount(item.revenueMinor)}
      </td>

      {/* Expenses */}
      <td className="px-2.5 py-3 lg:px-3.5 text-end font-mono text-text-secondary whitespace-nowrap tabular-nums">
        {formatAmount(item.expensesMinor)}
      </td>

      {/* Net Profit */}
      <td className="px-2.5 py-3 lg:px-3.5 text-end font-mono font-bold whitespace-nowrap tabular-nums">
        <span className={isProfitPositive ? 'text-success-text' : item.profitMinor < 0n ? 'text-danger-text' : 'text-text-secondary'}>
          {isProfitPositive ? `+${formatAmount(currentProfit)}` : formatAmount(currentProfit)}
        </span>
      </td>

      {/* Active Member Share */}
      <td className="px-2.5 py-3 lg:px-3.5 text-center whitespace-nowrap">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
            item.activeMemberPercent >= 80
              ? 'bg-success-bg text-success-text border border-success'
              : item.activeMemberPercent >= 60
                ? 'bg-warning-bg text-warning-text border border-warning'
                : 'bg-danger-bg text-danger-text border border-danger'
          }`}
        >
          {item.activeMemberPercent}%
        </span>
      </td>

      {/* Top Loss Reason / Growth Bottleneck */}
      <td className="sticky end-0 z-10 border-s border-border bg-card group-hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast px-2.5 py-3 lg:px-3.5 min-w-36 max-w-48 lg:min-w-40 lg:max-w-56">
        <div className="flex items-start gap-1.5 text-xs text-text-secondary">
          {item.topBottleneck && <ShieldAlert size={18} strokeWidth={2} className="text-warning-text shrink-0 mt-0.5" aria-hidden="true" />}
          <span className="font-medium text-text-primary break-words">{displayValue(item.topBottleneck)}</span>
        </div>
      </td>
    </tr>
  );
}

export default AdminDashboardBranchLeaderboardRow;
