import { MANAGER_DASHBOARD_OVERVIEW_API } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import { ManagerDashboardOverviewDataSchema } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/schemas/ManagerDashboardOverviewSchema';
import type {
  ManagerDashboardOverviewData,
  ManagerDashboardOverviewQueryParams,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewTypes';
import type { ApiResponse } from '@/lib/api';
import { apiFetch } from '@/lib/api';

/** Thrown when the backend returns a contract-blocked or unparseable dashboard response. */
export class ManagerDashboardOverviewContractBlockedError extends Error {
  readonly code = 'EXTERNAL_PRODUCT_DECISION_BLOCKED' as const;

  constructor() {
    super('Dashboard overview cannot be loaded until an authoritative API contract is supplied.');
    this.name = 'ManagerDashboardOverviewContractBlockedError';
  }
}

function buildOverviewUrl(params: ManagerDashboardOverviewQueryParams): string {
  const search = new URLSearchParams();
  if (params.timeRange) search.set('timeRange', params.timeRange);
  if (params.startDate) search.set('startDate', params.startDate);
  if (params.endDate) search.set('endDate', params.endDate);
  if (params.branchId) search.set('branchId', params.branchId);
  const query = search.toString();
  return query ? `${MANAGER_DASHBOARD_OVERVIEW_API.OVERVIEW}?${query}` : MANAGER_DASHBOARD_OVERVIEW_API.OVERVIEW;
}

/** Fetches dashboard overview data from the live backend and validates it with Zod at the API boundary. */
export async function fetchManagerDashboardData(
  params: ManagerDashboardOverviewQueryParams = {},
): Promise<ManagerDashboardOverviewData> {
  const response = await apiFetch<ApiResponse<unknown>>(buildOverviewUrl(params), { method: 'GET' });
  if (!response.success || !response.data) {
    throw new Error(response.message);
  }
  const parsed = ManagerDashboardOverviewDataSchema.safeParse(response.data);
  if (!parsed.success) {
    throw new ManagerDashboardOverviewContractBlockedError();
  }
  return parsed.data;
}
