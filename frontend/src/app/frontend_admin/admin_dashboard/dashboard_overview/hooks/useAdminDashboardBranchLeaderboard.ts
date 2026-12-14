// RESPONSIBILITY: Fetch and map live branch leaderboard summary metrics for the admin dashboard.
// DATA FLOW: AdminDashboardBranchLeaderboard -> useAdminDashboardBranchLeaderboard -> TanStack Query -> admin_dashboard_overview.api -> backend.
import { fetchAdminDashboardBranchSummary } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview.api';
import { adminDashboardOverviewQueryKeys } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview.query_keys';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { displayValue } from '@/lib/display_value';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

export type AdminDashboardTimeRange = 'today' | 'this_week' | 'this_month' | 'custom';

export interface BranchBenchmarkItem {
  id: string;
  name: string;
  city: string;
  managerName: string;
  totalSeats: number;
  occupiedSeats: number;
  occupancyRate: number;
  revenueMtdRupees: number;
  expensesMtdRupees: number;
  netProfitRupees: number;
  renewalRate: number;
  topBottleneck: string;
  revenueDisplay?: number;
  expensesDisplay?: number;
  profitDisplay?: number;
}

const API_RANGE_MAP: Record<AdminDashboardTimeRange, 'thisMonth' | 'last3Months' | 'thisYear'> = {
  today: 'thisMonth',
  this_week: 'thisMonth',
  this_month: 'thisMonth',
  custom: 'thisMonth',
};

export function useAdminDashboardBranchLeaderboard(timeRange?: AdminDashboardTimeRange) {
  const t = useTranslations('ADMIN_DASHBOARD');
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const branchId = !isAllBranches && selectedBranchId && selectedBranchId !== 'all' && selectedBranchId !== 'ALL' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? null;
  const scope = useMemo(() => ({ libraryId, branchId: branchId ?? null }), [libraryId, branchId]);
  const apiRange = API_RANGE_MAP[timeRange ?? 'this_month'] ?? 'thisMonth';

  const query = useQuery({
    queryKey: adminDashboardOverviewQueryKeys.leaderboard(scope, apiRange),
    queryFn: () => fetchAdminDashboardBranchSummary(apiRange),
    placeholderData: keepPreviousData,
  });

  const liveBranches = useMemo<BranchBenchmarkItem[]>(() => {
    const rows = query.data?.branchSummary ?? [];
    return rows.map((row) => {
      const totalSeats = Number(row.totalSeats ?? 0);
      const occupiedSeats = Number(row.occupiedSeats ?? 0);
      const revRupees = Math.round(Number(row.revenueMinor ?? 0) / 100);
      return {
        id: String(row.branchId ?? row.branchName ?? ''),
        name: displayValue(row.branchName),
        city: '—',
        managerName: '—',
        totalSeats,
        occupiedSeats,
        occupancyRate: totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0,
        revenueMtdRupees: Number.isFinite(revRupees) ? revRupees : 0,
        expensesMtdRupees: 0,
        netProfitRupees: Number.isFinite(revRupees) ? revRupees : 0,
        renewalRate: 0,
        topBottleneck: occupiedSeats === 0 && totalSeats > 0 ? t('LOW_SEAT_OCCUPANCY') : '—',
      };
    });
  }, [query.data, t]);

  return { liveBranches };
}
