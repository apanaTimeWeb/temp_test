import { ADMIN_DASHBOARD_OVERVIEW_API } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/config/admin_dashboard_overview.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminDashboardOverview<T = Record<string, unknown>>(branchId?: string) {
  const url =
    branchId && branchId !== 'all'
      ? `${ADMIN_DASHBOARD_OVERVIEW_API.GET}?branchId=${encodeURIComponent(branchId)}`
      : ADMIN_DASHBOARD_OVERVIEW_API.GET;
  return apiFetch<T>(url, { method: 'GET' });
}

export async function fetchAdminDashboardBranchSummary(range = 'thisMonth') {
  return apiFetch<{
    branchSummary?: Array<{
      branchId?: string;
      branchName?: string;
      activeMembers?: number;
      occupiedSeats?: number;
      totalSeats?: number;
      revenueMinor?: string;
    }>;
  }>(`${ADMIN_DASHBOARD_OVERVIEW_API.REPORTS}?range=${encodeURIComponent(range)}`, { method: 'GET' });
}
