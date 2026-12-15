// RESPONSIBILITY: Define the typed API/query boundary for security threats.
// FLOW: Feature caller -> superadmin_security/security_threats/api/superadmin_security_threats.api.ts -> apiFetch -> backend controller.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SECURITY_THREATS_API } from '@/app/frontend_superadmin/superadmin_security/security_threats/config/superadmin_security_threats.url_config';

export const SUPERADMIN_SECURITY_THREATS_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_THREATS_API,
} as const;

export async function fetchSecurityThreats(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_THREATS_API.LIST);
}

export async function createSecurityThreatRule(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_THREATS_API.CREATE, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}
