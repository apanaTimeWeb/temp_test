// RESPONSIBILITY: Fetch and map live branch leaderboard summary metrics for the admin dashboard.
// DATA FLOW: AdminDashboardBranchLeaderboard -> useAdminDashboardBranchLeaderboard -> admin_dashboard_overview.api -> backend.
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { fetchAdminDashboardBranchSummary } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview.api';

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

export function useAdminDashboardBranchLeaderboard(timeRange?: AdminDashboardTimeRange) {
  const [liveBranches, setLiveBranches] = useState<BranchBenchmarkItem[]>([]);

  useEffect(() => {
    let active = true;
    const apiRange = timeRange === 'this_month' ? 'thisMonth' : 'thisMonth';
    void fetchAdminDashboardBranchSummary(apiRange)
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load branch leaderboard', { id: 'admin-dashboard-branch-leaderboard' });
          return;
        }
        if (!res.data || !Array.isArray(res.data.branchSummary)) return;
        const mapped: BranchBenchmarkItem[] = res.data.branchSummary.map((row) => {
          const totalSeats = Number(row.totalSeats ?? 0);
          const occupiedSeats = Number(row.occupiedSeats ?? 0);
          const revRupees = Math.round(Number(row.revenueMinor ?? 0) / 100);
          return {
            id: String(row.branchId ?? row.branchName ?? ''),
            name: String(row.branchName ?? 'Branch'),
            city: '—',
            managerName: '—',
            totalSeats,
            occupiedSeats,
            occupancyRate: totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0,
            revenueMtdRupees: Number.isFinite(revRupees) ? revRupees : 0,
            expensesMtdRupees: 0,
            netProfitRupees: Number.isFinite(revRupees) ? revRupees : 0,
            renewalRate: 0,
            topBottleneck: occupiedSeats === 0 && totalSeats > 0 ? 'Low seat occupancy' : '—',
          };
        });
        setLiveBranches(mapped);
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load branch leaderboard', {
            id: 'admin-dashboard-branch-leaderboard',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [timeRange]);

  return { liveBranches };
}
