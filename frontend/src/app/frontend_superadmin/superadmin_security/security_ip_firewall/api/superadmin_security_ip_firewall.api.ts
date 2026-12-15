// RESPONSIBILITY: Define the typed API/query boundary for security ip firewall.
// FLOW: Feature caller -> superadmin_security/security_ip_firewall/api/superadmin_security_ip_firewall.api.ts -> apiFetch -> backend controller.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SECURITY_IP_FIREWALL_API } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/config/superadmin_security_ip_firewall.url_config';

export const SUPERADMIN_SECURITY_IP_FIREWALL_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_IP_FIREWALL_API,
} as const;

export async function fetchIpFirewallRules(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_IP_FIREWALL_API.LIST);
}

export async function createIpFirewallRule(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SECURITY_IP_FIREWALL_API.CREATE, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}

export async function deleteIpFirewallRule(
  id: string | number,
  idempotencyKey?: string,
): Promise<ApiResponse<{ deleted: boolean; id: string }>> {
  return apiFetch<{ deleted: boolean; id: string }>(SUPERADMIN_SECURITY_IP_FIREWALL_API.DELETE(id), {
    method: 'DELETE',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
}
