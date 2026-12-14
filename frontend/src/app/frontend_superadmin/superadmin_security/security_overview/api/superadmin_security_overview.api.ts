// RESPONSIBILITY: Define the typed API/query boundary for security overview.
// FLOW: Feature caller -> superadmin_security/security_overview/api/superadmin_security_overview.api.ts -> apiFetch -> backend controller.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SECURITY_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_security/security_overview/config/superadmin_security_overview.url_config';

export const SUPERADMINSECURITYOVERVIEW_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_OVERVIEW_API,
} as const;

export async function fetchSecurityOverview(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_OVERVIEW_API.GET);
}
