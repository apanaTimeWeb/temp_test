// RESPONSIBILITY: API client for admin_dashboard/dashboard_overview with Zod boundary validation and typed envelopes.
import { ADMIN_DASHBOARD_OVERVIEW_API } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/config/admin_dashboard_overview.url_config';
import {
  ADMIN_DASHBOARD_ALL_BRANCHES_VALUES,
  ADMIN_DASHBOARD_ERROR_CODES,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/admin_dashboard_overview.constants';
import {
  AdminDashboardRawBranchSummaryPayloadSchema,
  AdminDashboardRawOverviewSchema,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/schemas/admin_dashboard_overview.schemas';
import type {
  AdminDashboardBranchSummaryPayload,
  AdminDashboardOverviewPayload,
  AdminDashboardWindowParams,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import { apiFetch } from '@/lib/api';
import { ApiResponseError, type ApiResponse } from '@/lib/apiSchema';

export type { AdminDashboardBranchSummaryPayload, AdminDashboardOverviewPayload };

function buildDashboardWindowQs(params?: AdminDashboardWindowParams): string {
  const sp = new URLSearchParams();
  if (params?.branchId && !ADMIN_DASHBOARD_ALL_BRANCHES_VALUES.has(params.branchId)) {
    sp.set('branchId', params.branchId);
  }
  if (params?.range) {
    sp.set('range', params.range);
  }
  if (params?.startDate?.trim()) {
    sp.set('startDate', params.startDate.trim().slice(0, 10));
  }
  if (params?.endDate?.trim()) {
    sp.set('endDate', params.endDate.trim().slice(0, 10));
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

function assertSuccessEnvelope(res: ApiResponse<unknown>, fallbackErrorCode: string): unknown {
  if (!res.success) {
    throw new ApiResponseError(res.message || fallbackErrorCode, {
      errorCode: res.errorCode || fallbackErrorCode,
      statusCode: res.statusCode,
      requestId: res.requestId,
      validationErrors: res.validationErrors,
    });
  }
  return res.data ?? {};
}

/**
 * Fetches aggregated real-time Admin dashboard overview KPIs from GET /api/v1/admin/dashboard/overview.
 */
export async function fetchAdminDashboardOverview(
  branchIdOrParams?: string | AdminDashboardWindowParams,
): Promise<AdminDashboardOverviewPayload> {
  const params =
    typeof branchIdOrParams === 'string' ? { branchId: branchIdOrParams } : branchIdOrParams;
  const qs = buildDashboardWindowQs(params);
  const res = await apiFetch<ApiResponse<unknown>>(`${ADMIN_DASHBOARD_OVERVIEW_API.GET}${qs}`, {
    method: 'GET',
  });
  const data = assertSuccessEnvelope(res, ADMIN_DASHBOARD_ERROR_CODES.OVERVIEW_FETCH_FAILED);
  const parsed = AdminDashboardRawOverviewSchema.safeParse(data);
  if (!parsed.success) {
    throw new ApiResponseError(ADMIN_DASHBOARD_ERROR_CODES.OVERVIEW_INVALID_PAYLOAD, {
      errorCode: ADMIN_DASHBOARD_ERROR_CODES.OVERVIEW_INVALID_PAYLOAD,
    });
  }
  return parsed.data;
}

/**
 * Fetches per-branch leaderboard benchmarking summary from GET /api/v1/admin/dashboard/overview/branch-summary.
 */
export async function fetchAdminDashboardBranchSummary(
  rangeOrParams?: string | AdminDashboardWindowParams,
): Promise<AdminDashboardBranchSummaryPayload> {
  const params =
    typeof rangeOrParams === 'string'
      ? { range: rangeOrParams as AdminDashboardWindowParams['range'] }
      : rangeOrParams;
  const qs = buildDashboardWindowQs(params);
  const res = await apiFetch<ApiResponse<unknown>>(
    `${ADMIN_DASHBOARD_OVERVIEW_API.BRANCH_SUMMARY}${qs}`,
    { method: 'GET' },
  );
  const data = assertSuccessEnvelope(res, ADMIN_DASHBOARD_ERROR_CODES.BRANCH_SUMMARY_FETCH_FAILED);
  const parsed = AdminDashboardRawBranchSummaryPayloadSchema.safeParse(data);
  if (!parsed.success) {
    throw new ApiResponseError(ADMIN_DASHBOARD_ERROR_CODES.BRANCH_SUMMARY_INVALID_PAYLOAD, {
      errorCode: ADMIN_DASHBOARD_ERROR_CODES.BRANCH_SUMMARY_INVALID_PAYLOAD,
    });
  }
  return parsed.data;
}
