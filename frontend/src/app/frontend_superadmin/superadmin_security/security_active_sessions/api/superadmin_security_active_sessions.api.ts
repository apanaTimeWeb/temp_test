// RESPONSIBILITY: Define the typed API/query boundary for security active sessions.
// FLOW: Feature caller -> superadmin_security/security_active_sessions/api/superadmin_security_active_sessions.api.ts -> apiFetch -> backend controller.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/config/superadmin_security_active_sessions.url_config';

export const SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API,
} as const;

export async function fetchActiveSessions(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API.LIST);
}

export async function revokeActiveSession(sessionId: string, idempotencyKey?: string): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API.REVOKE(sessionId), {
    method: 'DELETE',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
}
