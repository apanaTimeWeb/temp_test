// RESPONSIBILITY: Typed API client for manager dashboard reports with Zod validation and safe error codes.

import { StatusCodes } from 'http-status-codes';

import { MANAGER_DASHBOARD_REPORTS_API } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/config/manager_dashboard_reports.url_config';
import { managerReportsSchema } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/schemas/ManagerDashboardReportsSchema';
import type {
  ManagerDashboardReportsData,
  ManagerDashboardReportsDateRange,
  ManagerDashboardReportsQueryParams,
} from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';
import { apiFetch } from '@/lib/api';

const HTTP_STATUS = {
  BAD_GATEWAY: StatusCodes.BAD_GATEWAY,
} as const;

export class ManagerDashboardReportsContractBlockedError extends Error {
  readonly code = 'MANAGER_DASHBOARD_REPORTS_API_CONTRACT_BLOCKED' as const;

  constructor() {
    super('MANAGER_DASHBOARD_REPORTS_API_CONTRACT_BLOCKED');
    this.name = 'ManagerDashboardReportsContractBlockedError';
  }
}

export class ManagerDashboardReportsRequestError extends Error {
  readonly statusCode: number;
  readonly errorCode: string;
  readonly safeMessage?: string;

  constructor(statusCode: number, errorCode: string, safeMessage?: string) {
    super(errorCode);
    this.name = 'ManagerDashboardReportsRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.safeMessage = safeMessage;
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

  const response = await apiFetch<unknown>(`${endpoint}?${params.toString()}`, { method: 'GET' });
  if (!response.success || !response.data) {
    throw new ManagerDashboardReportsRequestError(
      response.success ? HTTP_STATUS.BAD_GATEWAY : response.statusCode,
      response.success ? 'EMPTY_DATA' : response.errorCode || 'LOAD_FAILED',
      response.success ? undefined : response.message,
    );
  }
  const parsed = managerReportsSchema.safeParse(response.data);
  if (!parsed.success) {
    throw new ManagerDashboardReportsContractBlockedError();
  }
  return parsed.data;
}
