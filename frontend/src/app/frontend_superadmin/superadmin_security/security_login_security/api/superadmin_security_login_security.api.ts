// RESPONSIBILITY: Define the typed API/query boundary for security login security.
// FLOW: Feature caller -> superadmin_security/security_login_security/api/superadmin_security_login_security.api.ts -> apiFetch -> backend controller.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SECURITY_LOGIN_SECURITY_API } from '@/app/frontend_superadmin/superadmin_security/security_login_security/config/superadmin_security_login_security.url_config';

export const SUPERADMIN_SECURITY_LOGIN_SECURITY_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_LOGIN_SECURITY_API,
} as const;

export async function fetchLoginSecurityPolicy(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_LOGIN_SECURITY_API.GET);
}

export async function updateLoginSecurityPolicy(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_LOGIN_SECURITY_API.UPDATE, {
    method: 'PUT',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}
