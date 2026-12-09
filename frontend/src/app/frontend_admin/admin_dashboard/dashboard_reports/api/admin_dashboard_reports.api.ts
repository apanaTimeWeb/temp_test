import { ADMIN_DASHBOARD_REPORTS_API } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/config/admin_dashboard_reports.url_config';
import { AdminDashboardReportsAnalyticsApiResponseSchema } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/schemas/AdminDashboardReportsAnalyticsApiSchema';
import type { AdminDashboardReportsAnalyticsApiRecord } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { apiFetch } from '@/lib/api';
import { parseApiResponseData } from '@/lib/apiSchema';

function normalizeReportsEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (env.data && !Array.isArray(env.data) && typeof env.data === 'object') {
    const obj = env.data as Record<string, unknown>;
    if ('totalRevenueMinor' in obj || 'branchSummary' in obj || 'monthlySeries' in obj) {
      return { ...env, data: [obj] };
    }
  }
  return rawPayload;
}

/** Typed feature-owned transport boundary. The supplied scope does not define the full backend response contract. */
export async function fetchAdminDashboardReportsAnalytics(): Promise<AdminDashboardReportsAnalyticsApiRecord[]> {
  const payload = await apiFetch<unknown>(ADMIN_DASHBOARD_REPORTS_API.LIST);
  return parseApiResponseData(normalizeReportsEnvelope(payload), AdminDashboardReportsAnalyticsApiResponseSchema);
}


