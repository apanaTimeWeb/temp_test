// RESPONSIBILITY: Typed API client for manager dashboard overview with Zod validation and safe error codes.

import { StatusCodes } from 'http-status-codes';

import { MANAGER_DASHBOARD_OVERVIEW_API } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import { ManagerDashboardOverviewDataSchema } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/schemas/ManagerDashboardOverviewSchema';
import type {
  ManagerDashboardOverviewData,
  ManagerDashboardOverviewQueryParams,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewTypes';
import { apiFetch } from '@/lib/api';

const HTTP_STATUS = {
  BAD_GATEWAY: StatusCodes.BAD_GATEWAY,
} as const;

/** Thrown when the backend returns a contract-blocked or unparseable dashboard response. */
export class ManagerDashboardOverviewContractBlockedError extends Error {
  readonly code = 'EXTERNAL_PRODUCT_DECISION_BLOCKED' as const;

  constructor() {
    super('EXTERNAL_PRODUCT_DECISION_BLOCKED');
    this.name = 'ManagerDashboardOverviewContractBlockedError';
  }
}

export class ManagerDashboardOverviewRequestError extends Error {
  readonly statusCode: number;
  readonly errorCode: string;
  readonly safeMessage?: string;

  constructor(statusCode: number, errorCode: string, safeMessage?: string) {
    super(errorCode);
    this.name = 'ManagerDashboardOverviewRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.safeMessage = safeMessage;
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
  const response = await apiFetch<unknown>(buildOverviewUrl(params), { method: 'GET' });
  if (!response.success || !response.data) {
    throw new ManagerDashboardOverviewRequestError(
      response.success ? HTTP_STATUS.BAD_GATEWAY : response.statusCode,
      response.success ? 'EMPTY_DATA' : response.errorCode || 'LOAD_FAILED',
      response.success ? undefined : response.message,
    );
  }
  const parsed = ManagerDashboardOverviewDataSchema.safeParse(response.data);
  if (!parsed.success) {
    throw new ManagerDashboardOverviewContractBlockedError();
  }
  return parsed.data;
}
