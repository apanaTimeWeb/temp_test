// RESPONSIBILITY: Typed feature-owned API transport boundary for GET /api/v1/admin/reports with Zod validation.
import { ADMIN_DASHBOARD_REPORTS_API } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/config/admin_dashboard_reports.url_config';
import { AdminDashboardReportsAnalyticsApiResponseSchema } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/schemas/AdminDashboardReportsAnalyticsApiSchema';
import type { AdminDashboardReportsAnalyticsApiRecord } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { apiFetch } from '@/lib/api';
import { ApiResponseError, parseApiResponseData } from '@/lib/apiSchema';

function normalizeReportsEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (env.success === false) {
    const message =
      typeof env.message === 'string' && env.message.trim().length > 0
        ? env.message
        : 'ADMIN_DASHBOARD_REPORTS_FETCH_FAILED';
    throw new ApiResponseError(message, {
      errorCode: typeof env.errorCode === 'string' ? env.errorCode : 'ADMIN_DASHBOARD_REPORTS_FETCH_FAILED',
      statusCode: typeof env.statusCode === 'number' ? env.statusCode : undefined,
      requestId: typeof env.requestId === 'string' ? env.requestId : undefined,
    });
  }
  if (env.data && !Array.isArray(env.data) && typeof env.data === 'object') {
    const obj = env.data as Record<string, unknown>;
    if ('totalRevenueMinor' in obj || 'branchSummary' in obj || 'monthlySeries' in obj) {
      return { ...env, data: [obj] };
    }
  }
  return rawPayload;
}

/** Fetches Admin dashboard analytics reports from GET /api/v1/admin/reports. */
export async function fetchAdminDashboardReportsAnalytics(params?: {
  range?: string;
  branchId?: string;
}): Promise<AdminDashboardReportsAnalyticsApiRecord[]> {
  const qs = new URLSearchParams();
  if (params?.range) qs.set('range', params.range);
  if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') {
    qs.set('branchId', params.branchId);
  }
  const url = qs.toString()
    ? `${ADMIN_DASHBOARD_REPORTS_API.LIST}?${qs.toString()}`
    : ADMIN_DASHBOARD_REPORTS_API.LIST;
  const payload = await apiFetch<unknown>(url);
  return parseApiResponseData(
    normalizeReportsEnvelope(payload),
    AdminDashboardReportsAnalyticsApiResponseSchema,
  );
}
