// RESPONSIBILITY: Define the typed API/query boundary for dashboard overview.
// FLOW: Feature caller -> superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.api.ts -> apiFetch -> backend controller.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_DASHBOARD_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';
import { superadminDashboardOverviewLivePayloadSchema } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/schemas/SuperadminDashboardOverviewSchemas';
import type { SuperadminDashboardOverviewLivePayload } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';

export const SUPERADMINDASHBOARDOVERVIEW_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_DASHBOARD_OVERVIEW_API,
  reason: 'Verified against backend controller.',
} as const;

function unwrapDashboardPayload(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  if ('success' in rec && rec.success === false) return null;
  if ('data' in rec && rec.data && typeof rec.data === 'object' && !Array.isArray(rec.data)) {
    return rec.data as Record<string, unknown>;
  }
  return rec;
}

export async function fetchSuperadminDashboardOverview(
  timeRange?: string,
): Promise<ApiResponse<SuperadminDashboardOverviewLivePayload>> {
  const query = timeRange ? `?timeRange=${encodeURIComponent(timeRange)}` : '';
  const res = await apiFetch<unknown>(`${SUPERADMIN_DASHBOARD_OVERVIEW_API.GET}${query}`, { method: 'GET' });
  const candidate = unwrapDashboardPayload(res);
  if (candidate) {
    const parsed = superadminDashboardOverviewLivePayloadSchema.safeParse(candidate);
    if (parsed.success) {
      return {
        ...(res as ApiResponse<unknown>),
        success: true,
        data: parsed.data as SuperadminDashboardOverviewLivePayload,
      };
    }
  }
  throw new Error((res as { message?: string })?.message || 'Failed to load dashboard overview telemetry');
}
