// api/superadmin_integrations_overview.api.ts
// Feature-scoped API client with typed ApiResponse<T> envelope, Zod validation, and idempotency keys.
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
import {
  ApiGuardSimulationResultSchema,
  IntegrationGatewayResponseSchema,
  IntegrationLogResponseSchema,
  IntegrationSummarySchema,
  IntegrationsLibraryOptionSchema,
  PlanEntitlementResponseSchema,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/schemas/superadmin_integrations_overview.schema';
import type {
  GatewayUpdatePayload,
  IntegrationGatewayItem,
  IntegrationLogItem,
  IntegrationSummaryStats,
  PlanEntitlementItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

export async function fetchIntegrationSummary(): Promise<ApiResponse<IntegrationSummaryStats>> {
  const res = await apiFetch<IntegrationSummaryStats>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.summary);
  if (res.success && res.data) {
    const parsed = IntegrationSummarySchema.safeParse(res.data);
    if (parsed.success) {
      return { ...res, data: parsed.data };
    }
  }
  return res;
}

export async function fetchIntegrationGateways(): Promise<ApiResponse<IntegrationGatewayItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewaysList);
  const items = extractSuperadminArray(res);
  if (items) {
    const normalized = items.map((item) => normalizeGatewayItem((item ?? {}) as Record<string, unknown>));
    const parsed = IntegrationGatewayResponseSchema.array().safeParse(normalized);
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: parsed.success ? (parsed.data as IntegrationGatewayItem[]) : normalized,
    };
  }
  return res as ApiResponse<IntegrationGatewayItem[]>;
}

export async function fetchIntegrationGatewayDetail(id: string): Promise<ApiResponse<IntegrationGatewayItem>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewayDetail(id));
  if (!res.success) return res as ApiResponse<IntegrationGatewayItem>;
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: normalizeGatewayItem(raw ?? { id }),
  };
}

export async function updateIntegrationGateway(
  id: string,
  payload: GatewayUpdatePayload,
  idempotencyKey: string,
): Promise<ApiResponse<IntegrationGatewayItem>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewayUpdate(id), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      providerKey: resolveBackendProviderKey(id),
      enabled: Boolean(payload.isEnabled),
      environment: String(payload.environment ?? 'sandbox').toUpperCase() === 'PRODUCTION' ? 'PRODUCTION' : 'SANDBOX',
      credentials: payload.credentials ?? {},
      notes: payload.notes ?? '',
    }),
    idempotencyKey,
  });
  if (!res.success) return res as ApiResponse<IntegrationGatewayItem>;
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: normalizeGatewayItem(raw ?? { id, isEnabled: payload.isEnabled, environment: payload.environment }),
  };
}

export async function testIntegrationGatewayPing(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ status: string; latencyMs: number; message: string }>> {
  return apiFetch(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewayTestPing(id), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    idempotencyKey,
  });
}

export async function toggleIntegrationGateway(
  id: string,
  enabled: boolean,
  idempotencyKey: string,
): Promise<ApiResponse<IntegrationGatewayItem>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewayToggle(id), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      providerKey: resolveBackendProviderKey(id),
      enabled,
      environment: 'PRODUCTION',
    }),
    idempotencyKey,
  });
  if (!res.success) return res as ApiResponse<IntegrationGatewayItem>;
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: normalizeGatewayItem(raw ?? { id, enabled }),
  };
}

export async function fetchIntegrationLogs(): Promise<ApiResponse<IntegrationLogItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.logsList);
  const items = extractSuperadminArray(res);
  if (items) {
    const normalized = items.map((item) => normalizeLogItem((item ?? {}) as Record<string, unknown>));
    const parsed = IntegrationLogResponseSchema.array().safeParse(normalized);
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: parsed.success ? parsed.data : normalized,
    };
  }
  return res as ApiResponse<IntegrationLogItem[]>;
}

export async function fetchPlanEntitlements(): Promise<ApiResponse<PlanEntitlementItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.entitlementsList);
  const items = extractSuperadminArray(res);
  if (items) {
    const grouped = groupBackendEntitlements(items);
    const parsed = PlanEntitlementResponseSchema.array().safeParse(grouped);
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: parsed.success ? parsed.data : grouped,
    };
  }
  return res as ApiResponse<PlanEntitlementItem[]>;
}

export async function updatePlanEntitlement(
  planId: string,
  providerKey: string,
  enabled: boolean,
  idempotencyKey: string,
): Promise<ApiResponse<PlanEntitlementItem>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.entitlementUpdate, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      planCode: resolveBackendPlanCode(planId),
      providerKey: resolveBackendProviderKey(providerKey),
      allowed: enabled,
    }),
    idempotencyKey,
  });
  if (!res.success) {
    return res as ApiResponse<PlanEntitlementItem>;
  }
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  const grouped = groupBackendEntitlements([
    raw ?? { planCode: resolveBackendPlanCode(planId), providerKey: resolveBackendProviderKey(providerKey), allowed: enabled },
  ]);
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: grouped[0],
  };
}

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
  updateWebhookEndpoint,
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
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.libraries, {
    method: 'GET',
  });
  if (!res.success) return res as ApiResponse<IntegrationsLibraryOption[]>;
  const items = extractSuperadminArray(res);
  if (items) {
    const parsed = IntegrationsLibraryOptionSchema.array().safeParse(items);
    if (parsed.success) {
      return { ...(res as ApiResponse<unknown>), success: true, data: parsed.data };
    }
  }
  return res as ApiResponse<IntegrationsLibraryOption[]>;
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
  const res = await apiFetch<ApiGuardSimulationResult>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiGuardProbe, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
    idempotencyKey,
  });
  if (res.success && res.data) {
    const parsed = ApiGuardSimulationResultSchema.safeParse(res.data);
    if (parsed.success) {
      return { ...res, data: parsed.data };
    }
  }
  return res;
}
