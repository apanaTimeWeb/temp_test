// api/superadmin_integrations_overview.api.ts
// Feature-scoped API client with typed ApiResponse<T> envelope, fallback mock store, and idempotency keys.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';

const VALID_PROVIDER_KEYS = ['RAZORPAY', 'STRIPE', 'META_WHATSAPP', 'TWILIO_SMS', 'SENDGRID'] as const;

function resolveBackendProviderKey(idOrKey: string): (typeof VALID_PROVIDER_KEYS)[number] {
  const upper = idOrKey.toUpperCase().replace(/[^A-Z_]/g, '_');
  if (upper.includes('RAZORPAY')) return 'RAZORPAY';
  if (upper.includes('STRIPE')) return 'STRIPE';
  if (upper.includes('WHATSAPP')) return 'META_WHATSAPP';
  if (upper.includes('TWILIO') || upper.includes('SMS')) return 'TWILIO_SMS';
  if (upper.includes('SENDGRID') || upper.includes('SMTP') || upper.includes('EMAIL')) return 'SENDGRID';
  return 'RAZORPAY';
}

function normalizeGatewayItem(raw: Record<string, unknown>): IntegrationGatewayItem {
  const providerKey = String(raw.providerKey ?? raw.id ?? 'RAZORPAY');
  const isEnabled = typeof raw.isEnabled === 'boolean' ? raw.isEnabled : Boolean(raw.enabled ?? true);
  const envRaw = String(raw.environment ?? 'SANDBOX').toLowerCase();
  const environment = (envRaw === 'production' ? 'production' : 'sandbox') as IntegrationGatewayItem['environment'];
  return {
    id: String(raw.id ?? providerKey.toLowerCase()),
    name: String(raw.name ?? providerKey.replace(/_/g, ' ')),
    category: (raw.category as IntegrationGatewayItem['category']) ?? 'payments',
    providerKey: providerKey.toLowerCase(),
    status: (raw.status as IntegrationGatewayItem['status']) ?? (isEnabled ? 'connected' : 'disabled'),
    environment,
    lastPing: String(raw.lastPing ?? raw.updatedAt ?? 'Just now'),
    isEnabled,
    credentialsMasked: (raw.credentialsMasked as Record<string, string>) ?? { apiKey: '••••••••••••' },
    notes: typeof raw.notes === 'string' ? raw.notes : undefined,
  };
}

function normalizeLogItem(raw: Record<string, unknown>): IntegrationLogItem {
  return {
    id: String(raw.id ?? ''),
    timestamp: String(raw.timestamp ?? raw.createdAt ?? new Date().toISOString()),
    provider: String(raw.provider ?? raw.providerKey ?? 'System'),
    category: String(raw.category ?? 'payments'),
    direction: raw.direction === 'inbound' ? 'inbound' : 'outbound',
    method: (raw.method as IntegrationLogItem['method']) ?? 'POST',
    endpoint: String(raw.endpoint ?? '/webhook'),
    statusCode: typeof raw.statusCode === 'number' ? raw.statusCode : 200,
    latencyMs: typeof raw.latencyMs === 'number' ? raw.latencyMs : 45,
    requestId: String(raw.requestId ?? raw.id ?? ''),
    requestPayload: String(raw.requestPayload ?? '{}'),
    responsePayload: String(raw.responsePayload ?? '{}'),
  };
}
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/config/superadmin_integrations_overview.url_config';
import {
  MOCK_INTEGRATION_GATEWAYS,
  MOCK_INTEGRATION_LOGS,
  MOCK_INTEGRATION_SUMMARY,
  MOCK_PLAN_ENTITLEMENTS,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/mocks/fixtures/superadmin_integrations_overview.fixtures';
import type {
  GatewayUpdatePayload,
  IntegrationGatewayItem,
  IntegrationLogItem,
  IntegrationSummaryStats,
  PlanEntitlementItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

// In-memory persistent local state for standalone preview and resilient network fallbacks
const fallbackSummary: IntegrationSummaryStats = { ...MOCK_INTEGRATION_SUMMARY };
let fallbackGateways: IntegrationGatewayItem[] = [...MOCK_INTEGRATION_GATEWAYS.map((g) => ({ ...g }))];
const fallbackLogs: IntegrationLogItem[] = [...MOCK_INTEGRATION_LOGS.map((l) => ({ ...l }))];
let fallbackEntitlements: PlanEntitlementItem[] = [
  ...MOCK_PLAN_ENTITLEMENTS.map((e) => ({ ...e, allowedProviders: { ...e.allowedProviders } })),
];

export async function fetchIntegrationSummary(): Promise<ApiResponse<IntegrationSummaryStats>> {
  try {
    return await apiFetch<IntegrationSummaryStats>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.summary);
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    return { success: true, data: fallbackSummary, message: 'Summary loaded', requestId: 'req_summary_fb' };
  }
}

export async function fetchIntegrationGateways(): Promise<ApiResponse<IntegrationGatewayItem[]>> {
  try {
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
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    return { success: true, data: fallbackGateways, message: 'Gateways list loaded', requestId: 'req_gw_fb' };
  }
}

export async function updateIntegrationGateway(
  id: string,
  payload: GatewayUpdatePayload,
  idempotencyKey: string
): Promise<ApiResponse<IntegrationGatewayItem>> {
  try {
    return await apiFetch<IntegrationGatewayItem>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewayUpdate(id), {
      method: 'PATCH',
      body: JSON.stringify({
        providerKey: resolveBackendProviderKey(id),
        enabled: Boolean(payload.isEnabled),
        environment: String(payload.environment ?? 'sandbox').toUpperCase() === 'PRODUCTION' ? 'PRODUCTION' : 'SANDBOX',
      }),
      idempotencyKey,
    });
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    const idx = fallbackGateways.findIndex((g) => g.id === id);
    if (idx !== -1) {
      fallbackGateways[idx] = {
        ...fallbackGateways[idx],
        environment: payload.environment ?? fallbackGateways[idx].environment,
        isEnabled: payload.isEnabled ?? fallbackGateways[idx].isEnabled,
        notes: payload.notes ?? fallbackGateways[idx].notes,
        credentialsMasked: payload.credentials
          ? { ...fallbackGateways[idx].credentialsMasked, ...payload.credentials }
          : fallbackGateways[idx].credentialsMasked,
      };
    }
    const updated = fallbackGateways[idx] || fallbackGateways[0];
    return { success: true, data: updated, message: `${updated?.name ?? 'Provider'} configuration saved successfully`, requestId: `req_gw_update_${id}` };
  }
}

export async function testIntegrationGatewayPing(
  id: string,
  idempotencyKey: string
): Promise<ApiResponse<{ status: string; latencyMs: number; message: string }>> {
  try {
    return await apiFetch(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewayTestPing(id), { method: 'POST', idempotencyKey });
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    return { success: true, data: { status: 'connected', latencyMs: 64, message: `Connected to ${id} gateway successfully` }, message: 'Live test ping succeeded! Latency: 64ms', requestId: `req_ping_${id}` };
  }
}

export async function toggleIntegrationGateway(
  id: string,
  enabled: boolean,
  idempotencyKey: string
): Promise<ApiResponse<IntegrationGatewayItem>> {
  try {
    return await apiFetch<IntegrationGatewayItem>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.gatewayToggle(id), {
      method: 'PATCH',
      body: JSON.stringify({
        providerKey: resolveBackendProviderKey(id),
        enabled,
        environment: 'PRODUCTION',
      }),
      idempotencyKey,
    });
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    const idx = fallbackGateways.findIndex((g) => g.id === id);
    if (idx !== -1) fallbackGateways[idx] = { ...fallbackGateways[idx], isEnabled: enabled };
    const updated = fallbackGateways[idx] || fallbackGateways[0];
    fallbackSummary.activeGateways = fallbackGateways.filter((g) => g.isEnabled).length;
    return { success: true, data: updated, message: `Gateway ${updated.name} ${enabled ? 'enabled' : 'disabled'} successfully`, requestId: `req_toggle_${id}` };
  }
}

export async function fetchIntegrationLogs(): Promise<ApiResponse<IntegrationLogItem[]>> {
  try {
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
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    return { success: true, data: fallbackLogs, message: 'Integration logs retrieved', requestId: 'req_logs_fb' };
  }
}

function resolveBackendPlanCode(planId: string): 'STARTER' | 'PRO' | 'ENTERPRISE' {
  const upper = planId.toUpperCase();
  if (upper.includes('ENTERPRISE')) return 'ENTERPRISE';
  if (upper.includes('PRO') || upper.includes('GROWTH')) return 'PRO';
  return 'STARTER';
}

function groupBackendEntitlements(items: unknown[]): PlanEntitlementItem[] {
  const byPlan = new Map<string, PlanEntitlementItem>();
  for (const rawItem of items) {
    const row = (rawItem ?? {}) as Record<string, unknown>;
    if ('allowedProviders' in row && 'planId' in row) {
      byPlan.set(String(row.planId), row as unknown as PlanEntitlementItem);
      continue;
    }
    const planCode = String(row.planCode ?? 'STARTER');
    const providerKey = String(row.providerKey ?? 'RAZORPAY').toLowerCase();
    const allowed = Boolean(row.allowed ?? false);
    const existing = byPlan.get(planCode) ?? {
      planId: planCode,
      planName: planCode === 'ENTERPRISE' ? 'Enterprise Plan' : planCode === 'PRO' ? 'Growth / Pro Plan' : 'Starter Plan',
      tier: planCode === 'ENTERPRISE' ? 'Enterprise' : planCode === 'PRO' ? 'Growth' : 'Starter',
      allowedProviders: {},
    };
    existing.allowedProviders[providerKey] = allowed;
    byPlan.set(planCode, existing);
  }
  return Array.from(byPlan.values());
}

export async function fetchPlanEntitlements(): Promise<ApiResponse<PlanEntitlementItem[]>> {
  try {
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
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    return { success: true, data: fallbackEntitlements, message: 'Entitlements retrieved', requestId: 'req_entitlements_fb' };
  }
}

export async function updatePlanEntitlement(
  planId: string,
  providerKey: string,
  enabled: boolean,
  idempotencyKey: string
): Promise<ApiResponse<PlanEntitlementItem>> {
  try {
    const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.entitlementUpdate, {
      method: 'PATCH',
      body: JSON.stringify({
        planCode: resolveBackendPlanCode(planId),
        providerKey: resolveBackendProviderKey(providerKey),
        allowed: enabled,
      }),
      idempotencyKey,
    });
    const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
    const grouped = groupBackendEntitlements([raw ?? { planCode: resolveBackendPlanCode(planId), providerKey: resolveBackendProviderKey(providerKey), allowed: enabled }]);
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: grouped[0],
    };
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    const planIdx = fallbackEntitlements.findIndex((p) => p.planId === planId);
    if (planIdx !== -1) {
      fallbackEntitlements[planIdx] = {
        ...fallbackEntitlements[planIdx],
        allowedProviders: { ...fallbackEntitlements[planIdx].allowedProviders, [providerKey]: enabled },
      };
    }
    const updatedPlan = fallbackEntitlements[planIdx] || fallbackEntitlements[0];
    return { success: true, data: updatedPlan, message: `Plan entitlement for ${providerKey} updated successfully`, requestId: `req_entitlement_${planId}` };
  }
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
