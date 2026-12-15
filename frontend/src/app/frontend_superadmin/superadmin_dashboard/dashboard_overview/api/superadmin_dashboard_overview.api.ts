// RESPONSIBILITY: Define the typed API/query boundary for dashboard overview.
// FLOW: Feature caller -> superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.api.ts -> apiFetch -> backend controller.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_DASHBOARD_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';

export const SUPERADMINDASHBOARDOVERVIEW_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_DASHBOARD_OVERVIEW_API,
  reason: 'Verified against backend controller.',
} as const;

export async function fetchSuperadminDashboardOverview(timeRange?: string): Promise<ApiResponse<unknown>> {
  const query = timeRange ? `?timeRange=${encodeURIComponent(timeRange)}` : '';
  return apiFetch<unknown>(`${SUPERADMIN_DASHBOARD_OVERVIEW_API.GET}${query}`);
}
