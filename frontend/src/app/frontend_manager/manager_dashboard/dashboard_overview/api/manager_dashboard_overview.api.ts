import { MANAGER_DASHBOARD_OVERVIEW_API } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import { ManagerDashboardOverviewDataSchema } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/schemas/ManagerDashboardOverviewSchema';
import type { ManagerDashboardOverviewData } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewTypes';
import { apiFetch } from '@/lib/api';

/** The supplied frontend contract does not define an external dashboard overview API endpoint. */
export class ManagerDashboardOverviewContractBlockedError extends Error {
  readonly code = 'EXTERNAL_PRODUCT_DECISION_BLOCKED' as const;

  constructor() {
    super('Dashboard overview cannot be loaded until an authoritative API contract is supplied.');
    this.name = 'ManagerDashboardOverviewContractBlockedError';
  }
}

export async function fetchManagerDashboardData(): Promise<ManagerDashboardOverviewData> {
  const response = await apiFetch<unknown>(MANAGER_DASHBOARD_OVERVIEW_API.OVERVIEW, { method: 'GET' });
  if (!response.success || !response.data) {
    throw new Error(response.message || 'Unable to load manager dashboard overview.');
  }
  return ManagerDashboardOverviewDataSchema.parse(response.data);
}
