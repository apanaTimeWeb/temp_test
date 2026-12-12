// RESPONSIBILITY: Define the typed API/query boundary for security audit logs.
// FLOW: Feature caller -> superadmin_security/security_audit_logs/api/superadmin_security_audit_logs.api.ts -> apiFetch -> backend controller.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SECURITY_AUDIT_LOGS_API } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/config/superadmin_security_audit_logs.url_config';

export const SUPERADMIN_SECURITY_AUDIT_LOGS_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_AUDIT_LOGS_API,
} as const;

export async function fetchSecurityAuditLogs(format?: 'json' | 'rag'): Promise<ApiResponse<unknown>> {
  const qs = format ? `?format=${encodeURIComponent(format)}` : '';
  return apiFetch<unknown>(`${SUPERADMIN_SECURITY_AUDIT_LOGS_API.LIST}${qs}`);
}
