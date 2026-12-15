// RESPONSIBILITY: Define the typed API/query boundary for security password policy.
// FLOW: Feature caller -> superadmin_security/security_password_policy/api/superadmin_security_password_policy.api.ts -> apiFetch -> backend controller.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SECURITY_PASSWORD_POLICY_API } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/config/superadmin_security_password_policy.url_config';

export const SUPERADMIN_SECURITY_PASSWORD_POLICY_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_PASSWORD_POLICY_API,
} as const;

export async function fetchPasswordPolicy(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_PASSWORD_POLICY_API.GET);
}

export async function updatePasswordPolicy(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_PASSWORD_POLICY_API.UPDATE, {
    method: 'PUT',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}
