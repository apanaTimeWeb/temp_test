import { MANAGER_DASHBOARD_REPORTS_API } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/config/manager_dashboard_reports.url_config';
import { managerReportsSchema } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/schemas/ManagerDashboardReportsSchema';
import type {
  ManagerDashboardReportsData,
  ManagerDashboardReportsDateRange,
  ManagerDashboardReportsQueryParams,
} from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';
import { apiFetch, type ApiResponse } from '@/lib/api';

function unwrapManagerApiResponse<T>(response: ApiResponse<T>, fallbackMessage: string): T {
  if (!response.success) {
    throw Object.assign(new Error(response.message || fallbackMessage), {
      code: response.errorCode,
      status: response.statusCode,
      requestId: response.requestId,
    });
  }
  return response.data;
}

export class ManagerDashboardReportsContractBlockedError extends Error {
  readonly code = 'MANAGER_DASHBOARD_REPORTS_API_CONTRACT_BLOCKED';
  constructor() {
    super('Manager reports cannot be loaded because the authoritative API contract was not supplied.');
    this.name = 'ManagerDashboardReportsContractBlockedError';
  }
}

export async function fetchManagerReports(
  dateRangeOrParams: ManagerDashboardReportsDateRange | ManagerDashboardReportsQueryParams,
): Promise<ManagerDashboardReportsData> {
  const endpoint = MANAGER_DASHBOARD_REPORTS_API.REPORTS;
  if (!endpoint) throw new ManagerDashboardReportsContractBlockedError();

  const normalized: ManagerDashboardReportsQueryParams =
    typeof dateRangeOrParams === 'string' ? { dateRange: dateRangeOrParams } : dateRangeOrParams;

  const params = new URLSearchParams({ range: normalized.dateRange });
  if (normalized.startDate) params.set('startDate', normalized.startDate);
  if (normalized.endDate) params.set('endDate', normalized.endDate);
  if (normalized.branchId) params.set('branchId', normalized.branchId);

  const response = await apiFetch<ApiResponse<unknown>>(`${endpoint}?${params.toString()}`, { method: 'GET' });
  const data = unwrapManagerApiResponse(response, 'Unable to load manager reports.');
  const parsed = managerReportsSchema.safeParse(data);
  if (!parsed.success) {
    throw new ManagerDashboardReportsContractBlockedError();
  }
  return parsed.data;
}
