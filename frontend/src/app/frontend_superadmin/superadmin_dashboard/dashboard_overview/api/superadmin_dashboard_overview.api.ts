// RESPONSIBILITY: Define the typed API/query boundary for dashboard overview.
// FLOW: Feature caller -> superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.api.ts -> apiFetch -> backend controller.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_DASHBOARD_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';
import { superadminDashboardOverviewLivePayloadSchema } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/schemas/SuperadminDashboardOverviewSchemas';
import type {
  SuperadminDashboardFilterState,
  SuperadminDashboardOverviewLivePayload,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';

export const SUPERADMINDASHBOARDOVERVIEW_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_DASHBOARD_OVERVIEW_API,
  reason: 'Verified against backend controller.',
} as const;

const UNSAFE_API_MSG_RE = /postgres|sql|syntax|stack|exception|at\s+\w+|econnrefused|timeout\s+of/i;
function safeApiError(res: unknown, fallback: string): string {
  const msg = res && typeof res === 'object' ? (res as { message?: unknown }).message : undefined;
  return typeof msg === 'string' && msg.trim() && msg.trim().length <= 180 && !UNSAFE_API_MSG_RE.test(msg) ? msg.trim() : fallback;
}
export class DashboardOverviewRequestError extends Error {
  readonly statusCode: number;
  readonly errorCode: string;
  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'DashboardOverviewRequestError';
    this.statusCode = typeof statusCode === 'number' ? statusCode : 0;
    this.errorCode = typeof errorCode === 'string' && /^[A-Z0-9._-]{1,80}$/.test(errorCode) ? errorCode : '';
  }
}
function toRequestError(res: unknown, fallback: string): DashboardOverviewRequestError {
  const obj = res && typeof res === 'object' ? (res as { statusCode?: unknown; errorCode?: unknown }) : undefined;
  return new DashboardOverviewRequestError(
    safeApiError(res, fallback),
    typeof obj?.statusCode === 'number' ? obj.statusCode : undefined,
    typeof obj?.errorCode === 'string' ? obj.errorCode : undefined,
  );
}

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
  filters?: Partial<SuperadminDashboardFilterState> | string,
): Promise<ApiResponse<SuperadminDashboardOverviewLivePayload>> {
  const qs = new URLSearchParams();
  if (typeof filters === 'string') {
    if (filters) qs.set('timeRange', filters);
  } else if (filters) {
    if (filters.timeRange) qs.set('timeRange', filters.timeRange);
    if (filters.timeRange === 'custom') {
      if (filters.startDate) qs.set('startDate', filters.startDate);
      if (filters.endDate) qs.set('endDate', filters.endDate);
    }
    if (filters.account && filters.account !== 'all') qs.set('libraryId', filters.account);
    if (filters.branch && filters.branch !== 'all') qs.set('branchId', filters.branch);
    if (filters.plan && filters.plan !== 'all') qs.set('planId', filters.plan);
    if (filters.status && filters.status !== 'all') qs.set('status', filters.status);
    if ('loginRole' in filters && typeof (filters as { loginRole?: unknown }).loginRole === 'string') {
      const lr = String((filters as { loginRole?: string }).loginRole).toUpperCase();
      if (lr === 'SUPERADMIN' || lr === 'ADMIN' || lr === 'MANAGER') qs.set('loginRole', lr);
    }
  }
  const query = qs.toString() ? `?${qs.toString()}` : '';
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
  throw toRequestError(res, 'Failed to load dashboard overview telemetry');
}
