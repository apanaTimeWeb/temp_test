// RESPONSIBILITY: Define the typed API/query boundary for system health overview.
// FLOW: Feature caller -> superadmin_system/system_health_overview/api/superadmin_system_health_overview.api.ts -> apiFetch -> backend controller.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/config/superadmin_system_health_overview.url_config';

export const SUPERADMINSYSTEMHEALTHOVERVIEW_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API,
} as const;

export async function fetchSystemHealthOverview(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API.GET);
}
