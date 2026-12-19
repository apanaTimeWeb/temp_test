// RESPONSIBILITY: Define the typed API/query boundary for security ip firewall.
// FLOW: Feature caller -> superadmin_security/security_ip_firewall/api/superadmin_security_ip_firewall.api.ts -> apiFetch -> Zod validation -> backend controller.
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import {
  extractIpFirewallArray,
  extractIpFirewallObject,
} from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/utils/SuperadminSecurityIpFirewallEnvelope';
import { SUPERADMIN_SECURITY_IP_FIREWALL_API } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/config/superadmin_security_ip_firewall.url_config';
import {
  IpFirewallCreateRuleRequestSchema,
  IpFirewallDeletePayloadSchema,
  IpFirewallListPayloadSchema,
  IpFirewallRuleRecordSchema,
  type IpFirewallCreateRuleRequestDto,
  type IpFirewallDeletePayloadDto,
  type IpFirewallListPayloadDto,
  type IpFirewallRuleRecordDto,
} from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/schemas/SuperadminSecurityIpFirewallPolicySchema';

export const SUPERADMIN_SECURITY_IP_FIREWALL_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SECURITY_IP_FIREWALL_API,
} as const;

export interface FetchIpFirewallRulesQuery {
  page?: number;
  limit?: number;
  action?: 'ALL' | 'ALLOW' | 'BLOCK';
  search?: string;
}

function assertApiOk(res: unknown, fallbackMessage: string): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success: unknown }).success === false) {
    const msg = (res as { message?: unknown }).message;
    throw new Error(typeof msg === 'string' && msg.trim() ? msg : fallbackMessage);
  }
}

export async function fetchIpFirewallRules(
  query: FetchIpFirewallRulesQuery = {},
): Promise<IpFirewallListPayloadDto> {
  const params = new URLSearchParams();
  if (query.page !== undefined) params.set('page', String(query.page));
  if (query.limit !== undefined) params.set('limit', String(query.limit));
  if (query.action) params.set('action', query.action);
  if (query.search && query.search.trim().length > 0) params.set('search', query.search.trim());
  const qs = params.toString();
  const url = qs
    ? `${SUPERADMIN_SECURITY_IP_FIREWALL_API.LIST}?${qs}`
    : SUPERADMIN_SECURITY_IP_FIREWALL_API.LIST;

  const res = await apiFetch<unknown>(url);
  assertApiOk(res, 'Failed to load IP firewall rules');

  const obj = extractIpFirewallObject(res);
  if (obj && Array.isArray(obj.items)) {
    const parsed = IpFirewallListPayloadSchema.safeParse(obj);
    if (!parsed.success) {
      throw new Error('Invalid IP firewall rules response payload');
    }
    return parsed.data;
  }

  const rawItems = extractIpFirewallArray(res);
  if (!rawItems) {
    throw new Error('Unexpected IP firewall response shape');
  }
  const parsed = IpFirewallListPayloadSchema.safeParse({ total: rawItems.length, items: rawItems });
  if (!parsed.success) {
    throw new Error('Invalid IP firewall rule items');
  }
  return parsed.data;
}

export async function createIpFirewallRule(
  payload: IpFirewallCreateRuleRequestDto,
  idempotencyKey?: string,
): Promise<IpFirewallRuleRecordDto> {
  const requestParsed = IpFirewallCreateRuleRequestSchema.safeParse(payload);
  if (!requestParsed.success) {
    throw new Error(requestParsed.error.issues[0]?.message || 'Invalid IP firewall rule payload');
  }

  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_IP_FIREWALL_API.CREATE, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(requestParsed.data),
  });
  assertApiOk(res, 'Failed to save IP firewall rule');

  const obj = extractIpFirewallObject(res);
  const parsed = IpFirewallRuleRecordSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid created IP firewall rule response');
  }
  return parsed.data;
}

export async function deleteIpFirewallRule(
  id: string | number,
  idempotencyKey?: string,
): Promise<IpFirewallDeletePayloadDto> {
  const res = await apiFetch<unknown>(SUPERADMIN_SECURITY_IP_FIREWALL_API.DELETE(id), {
    method: 'DELETE',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
  assertApiOk(res, 'Failed to remove IP firewall rule');

  const obj = extractIpFirewallObject(res);
  const parsed = IpFirewallDeletePayloadSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid delete IP firewall rule response');
  }
  return parsed.data;
}
