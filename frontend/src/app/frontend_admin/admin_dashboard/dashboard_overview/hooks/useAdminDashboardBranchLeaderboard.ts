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

export function useAdminDashboardBranchLeaderboard(
  timeRange?: AdminDashboardTimeRange,
  customStartDate?: string,
  customEndDate?: string,
) {
  const t = useTranslations('ADMIN_DASHBOARD');
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const branchId = !isAllBranches && selectedBranchId && selectedBranchId !== 'all' && selectedBranchId !== 'ALL' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? null;
  const scope = useMemo(() => ({ libraryId, branchId: branchId ?? null }), [libraryId, branchId]);
  const apiRange = timeRange ?? 'this_month';
  const queryStart = apiRange === 'custom' && customStartDate ? customStartDate : undefined;
  const queryEnd = apiRange === 'custom' && customEndDate ? customEndDate : undefined;
  const hasValidCustomRange = apiRange !== 'custom' || !customStartDate || !customEndDate || customStartDate <= customEndDate;

  const query = useQuery({
    queryKey: adminDashboardOverviewQueryKeys.leaderboard(scope, apiRange, { startDate: queryStart, endDate: queryEnd }),
    queryFn: () => fetchAdminDashboardBranchSummary({ branchId, range: apiRange, startDate: queryStart, endDate: queryEnd }),
    enabled: hasValidCustomRange,
    placeholderData: keepPreviousData,
  });

  const currency = query.data?.currency || 'INR';

  const liveBranches = useMemo<BranchBenchmarkItem[]>(() => {
    const rows = query.data?.branchSummary ?? [];
    return rows.map((row) => {
      const totalSeats = Number(row.totalSeats ?? 0);
      const occupiedSeats = Number(row.occupiedSeats ?? 0);
      const revMajor = Math.round(Number(row.revenueMinor ?? 0) / 100);
      const expMajor = Math.round(Number(row.expensesMinor ?? 0) / 100);
      const safeRev = Number.isFinite(revMajor) ? revMajor : 0;
      const safeExp = Number.isFinite(expMajor) ? expMajor : 0;
      const openComplaints = Number(row.openComplaints ?? 0);
      return {
        id: String(row.branchId ?? row.branchName ?? ''),
        name: displayValue(row.branchName),
        city: displayValue(row.city, '—'),
        managerName: displayValue(row.managerName, '—'),
        totalSeats,
        occupiedSeats,
        occupancyRate: totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0,
        revenueMtdRupees: safeRev,
        expensesMtdRupees: safeExp,
        netProfitRupees: safeRev - safeExp,
        renewalRate: Number(row.renewalRate ?? 0),
        topBottleneck:
          openComplaints > 0
            ? `${openComplaints} open complaint(s)`
            : occupiedSeats === 0 && totalSeats > 0
              ? t('LOW_SEAT_OCCUPANCY')
              : '—',
      };
    });
  }, [query.data, t]);

  return { liveBranches, currency };
}
