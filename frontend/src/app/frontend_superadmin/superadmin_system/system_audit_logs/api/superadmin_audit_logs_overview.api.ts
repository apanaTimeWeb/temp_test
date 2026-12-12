// RESPONSIBILITY: Define the typed API/query boundary for system audit logs.
// FLOW: Feature caller -> superadmin_system/system_audit_logs/api/superadmin_audit_logs_overview.api.ts -> apiFetch -> backend controller.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SYSTEM_AUDIT_LOGS_API } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/config/superadmin_audit_logs.url_config';

export const SUPERADMINAUDITLOGSOVERVIEW_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SYSTEM_AUDIT_LOGS_API,
} as const;

export async function fetchSystemAuditLogs(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SYSTEM_AUDIT_LOGS_API.LIST);
}
