// RESPONSIBILITY: Define the typed API/query boundary for security mfa.
// FLOW: Feature caller -> superadmin_security/security_mfa/api/superadmin_security_mfa.api.ts -> apiFetch -> backend controller.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SECURITY_MFA_API } from '@/app/frontend_superadmin/superadmin_security/security_mfa/config/superadmin_security_mfa.url_config';

export const SUPERADMIN_SECURITY_MFA_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_MFA_API,
} as const;

export async function fetchMfaPolicy(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_MFA_API.GET);
}

export async function updateMfaPolicy(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_MFA_API.UPDATE, {
    method: 'PUT',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}
