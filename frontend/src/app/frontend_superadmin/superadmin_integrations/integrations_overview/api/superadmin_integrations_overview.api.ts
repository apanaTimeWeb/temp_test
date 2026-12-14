// api/superadmin_integrations_overview.api.ts
// Feature-scoped API client with typed ApiResponse<T> envelope and idempotency keys.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  groupBackendEntitlements,
  normalizeGatewayItem,
  normalizeLogItem,
  resolveBackendPlanCode,
  resolveBackendProviderKey,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_overviewNormalizers';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/config/superadmin_integrations_overview.url_config';
import type {
  GatewayUpdatePayload,
  IntegrationGatewayItem,
  IntegrationLogItem,
  IntegrationSummaryStats,
  PlanEntitlementItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

export async function fetchIntegrationSummary(): Promise<ApiResponse<IntegrationSummaryStats>> {
  return apiFetch<IntegrationSummaryStats>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.summary);
}

export async function fetchIntegrationGateways(): Promise<ApiResponse<IntegrationGatewayItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewaysList);
  const items = extractSuperadminArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items.map((item) => normalizeGatewayItem((item ?? {}) as Record<string, unknown>)),
    };
  }
  return res as ApiResponse<IntegrationGatewayItem[]>;
}

export async function updateIntegrationGateway(
  id: string,
  payload: GatewayUpdatePayload,
  idempotencyKey: string
): Promise<ApiResponse<IntegrationGatewayItem>> {
  return apiFetch<IntegrationGatewayItem>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewayUpdate(id), {
    method: 'PATCH',
    body: JSON.stringify({
      providerKey: resolveBackendProviderKey(id),
      enabled: Boolean(payload.isEnabled),
      environment: String(payload.environment ?? 'sandbox').toUpperCase() === 'PRODUCTION' ? 'PRODUCTION' : 'SANDBOX',
    }),
    idempotencyKey,
  });
}

export async function testIntegrationGatewayPing(
  id: string,
  idempotencyKey: string
): Promise<ApiResponse<{ status: string; latencyMs: number; message: string }>> {
  return apiFetch(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewayTestPing(id), { method: 'POST', idempotencyKey });
}

export async function toggleIntegrationGateway(
  id: string,
  enabled: boolean,
  idempotencyKey: string
): Promise<ApiResponse<IntegrationGatewayItem>> {
  return apiFetch<IntegrationGatewayItem>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewayToggle(id), {
    method: 'PATCH',
    body: JSON.stringify({
      providerKey: resolveBackendProviderKey(id),
      enabled,
      environment: 'PRODUCTION',
    }),
    idempotencyKey,
  });
}

export async function fetchIntegrationLogs(): Promise<ApiResponse<IntegrationLogItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.logsList);
  const items = extractSuperadminArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items.map((item) => normalizeLogItem((item ?? {}) as Record<string, unknown>)),
    };
  }
  return res as ApiResponse<IntegrationLogItem[]>;
}

export async function fetchPlanEntitlements(): Promise<ApiResponse<PlanEntitlementItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.entitlementsList);
  const items = extractSuperadminArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: groupBackendEntitlements(items),
    };
  }
  return res as ApiResponse<PlanEntitlementItem[]>;
}

export async function updatePlanEntitlement(
  planId: string,
  providerKey: string,
  enabled: boolean,
  idempotencyKey: string
): Promise<ApiResponse<PlanEntitlementItem>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.entitlementUpdate, {
    method: 'PATCH',
    body: JSON.stringify({
      planCode: resolveBackendPlanCode(planId),
      providerKey: resolveBackendProviderKey(providerKey),
      allowed: enabled,
    }),
    idempotencyKey,
  });
  if (res && typeof res === 'object' && 'success' in res && !res.success) {
    return res as ApiResponse<PlanEntitlementItem>;
  }
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  const grouped = groupBackendEntitlements([raw ?? { planCode: resolveBackendPlanCode(planId), providerKey: resolveBackendProviderKey(providerKey), allowed: enabled }]);
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: grouped[0],
  };
}

// Re-export webhooks, keys, and rate limits API functions from dedicated module
export {
  createApiKey,
  createWebhookEndpoint,
  deleteWebhookEndpoint,
  fetchApiKeys,
  fetchRateLimits,
  fetchWebhookEndpoints,
  fetchWebhookRetries,
  revokeApiKey,
  rotateApiKey,
  testWebhookPing,
  triggerWebhookRetry,
  updateRateLimits,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_webhooks_keys.api';

export interface IntegrationsLibraryOption {
  id: string;
  name: string;
  code: string;
}

export interface ApiGuardSimulationResult {
  status: number;
  allowed: boolean;
  latencyMs: number;
  curlCommand: string;
  requestHeaders: Record<string, string>;
  responsePayload: Record<string, unknown>;
}

export async function fetchIntegrationsLibraries(): Promise<ApiResponse<IntegrationsLibraryOption[]>> {
  return apiFetch<IntegrationsLibraryOption[]>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.libraries, {
    method: 'GET',
  });
}

export async function runApiGuardProbe(
  payload: {
    libraryId?: string;
    tenantName?: string;
    endpoint: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE';
    scenario: 'authorized' | 'feature_disabled' | 'rate_limit' | 'unauthorized' | 'ip_restricted';
  },
  idempotencyKey: string,
): Promise<ApiResponse<ApiGuardSimulationResult>> {
  return apiFetch<ApiGuardSimulationResult>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiGuardProbe, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
    idempotencyKey,
  });
}
