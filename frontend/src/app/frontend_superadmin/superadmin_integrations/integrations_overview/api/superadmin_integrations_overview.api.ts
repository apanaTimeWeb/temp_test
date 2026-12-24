// api/superadmin_integrations_overview.api.ts
// Feature-scoped API client (<=200 lines) with typed ApiResponse<T>, Zod validation, and zero barrel re-exports.
import { StatusCodes } from 'http-status-codes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import {
  buildIntegrationsInvalidResponse,
  extractIntegrationsArray,
  unwrapIntegrationsRecord,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_overviewEnvelope';
import {
  groupBackendEntitlements,
  normalizeGatewayItem,
  normalizeLogItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_overviewNormalizers';
import {
  resolveBackendPlanCode,
  resolveBackendProviderKey,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_providerKeyHelpers';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/config/superadmin_integrations_overview.url_config';
import {
  IntegrationGatewayResponseSchema,
  IntegrationLogResponseSchema,
  IntegrationSummarySchema,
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
    if (parsed.success) return { ...res, data: parsed.data };
  }
  return res;
}

export async function fetchIntegrationGateways(): Promise<ApiResponse<IntegrationGatewayItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewaysList);
  const items = extractIntegrationsArray(res);
  if (items) {
    const normalized = items.map((item) => normalizeGatewayItem((item ?? {}) as Record<string, unknown>));
    const parsed = IntegrationGatewayResponseSchema.array().safeParse(normalized);
    return { ...(res as ApiResponse<unknown>), success: true, data: parsed.success ? (parsed.data as IntegrationGatewayItem[]) : normalized };
  }
  return res as ApiResponse<IntegrationGatewayItem[]>;
}

export async function fetchIntegrationGatewayDetail(id: string): Promise<ApiResponse<IntegrationGatewayItem>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewayDetail(id));
  if (!res.success) return res as ApiResponse<IntegrationGatewayItem>;
  const raw = unwrapIntegrationsRecord(res);
  if (!raw) return buildIntegrationsInvalidResponse(res.requestId, 'Empty gateway detail response', StatusCodes.BAD_GATEWAY);
  return { ...(res as ApiResponse<unknown>), success: true, data: normalizeGatewayItem(raw) };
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
  const raw = unwrapIntegrationsRecord(res);
  if (!raw) return buildIntegrationsInvalidResponse(res.requestId, 'Empty gateway update response', StatusCodes.BAD_GATEWAY);
  return { ...(res as ApiResponse<unknown>), success: true, data: normalizeGatewayItem(raw) };
}

export async function testIntegrationGatewayPing(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ status: string; latencyMs: number; message: string }>> {
  return apiFetch<{ status: string; latencyMs: number; message: string }>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewayTestPing(id), {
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
    body: JSON.stringify({ providerKey: resolveBackendProviderKey(id), enabled }),
    idempotencyKey,
  });
  if (!res.success) return res as ApiResponse<IntegrationGatewayItem>;
  const raw = unwrapIntegrationsRecord(res);
  if (!raw) return buildIntegrationsInvalidResponse(res.requestId, 'Empty gateway toggle response', StatusCodes.BAD_GATEWAY);
  return { ...(res as ApiResponse<unknown>), success: true, data: normalizeGatewayItem(raw) };
}

export async function fetchIntegrationLogs(): Promise<ApiResponse<IntegrationLogItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.logsList);
  const items = extractIntegrationsArray(res);
  if (items) {
    const normalized = items.map((item) => normalizeLogItem((item ?? {}) as Record<string, unknown>));
    const parsed = IntegrationLogResponseSchema.array().safeParse(normalized);
    return { ...(res as ApiResponse<unknown>), success: true, data: parsed.success ? parsed.data : normalized };
  }
  return res as ApiResponse<IntegrationLogItem[]>;
}

export async function fetchPlanEntitlements(): Promise<ApiResponse<PlanEntitlementItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.entitlementsList);
  const items = extractIntegrationsArray(res);
  if (items) {
    const grouped = groupBackendEntitlements(items);
    const parsed = PlanEntitlementResponseSchema.array().safeParse(grouped);
    return { ...(res as ApiResponse<unknown>), success: true, data: parsed.success ? parsed.data : grouped };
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
    body: JSON.stringify({ planCode: resolveBackendPlanCode(planId), providerKey: resolveBackendProviderKey(providerKey), allowed: enabled }),
    idempotencyKey,
  });
  if (!res.success) return res as ApiResponse<PlanEntitlementItem>;
  const raw = unwrapIntegrationsRecord(res);
  if (!raw) return buildIntegrationsInvalidResponse(res.requestId, 'Empty entitlement update response', StatusCodes.BAD_GATEWAY);
  const grouped = groupBackendEntitlements([raw]);
  if (!grouped[0]) return buildIntegrationsInvalidResponse(res.requestId, 'Invalid entitlement update payload', StatusCodes.BAD_GATEWAY);
  return { ...(res as ApiResponse<unknown>), success: true, data: grouped[0] };
}
