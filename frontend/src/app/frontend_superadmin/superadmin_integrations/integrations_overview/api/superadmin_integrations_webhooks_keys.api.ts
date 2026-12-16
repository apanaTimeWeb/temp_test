// api/superadmin_integrations_webhooks_keys.api.ts
// API client functions for webhooks, webhook retries, API keys, and rate-limit policies with Zod validation.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  normalizeApiKeyItem,
  normalizeWebhookItem,
  normalizeWebhookRetryItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_webhooks_keysNormalizers';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/config/superadmin_integrations_overview.url_config';
import {
  ApiKeyResponseSchema,
  RateLimitPolicyResponseSchema,
  WebhookEndpointResponseSchema,
  WebhookRetryResponseSchema,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/schemas/superadmin_integrations_overview.schema';
import type {
  ApiKeyCreatePayload,
  ApiKeyCreatedResult,
  ApiKeyItem,
  RateLimitPolicy,
  WebhookCreatePayload,
  WebhookEndpointItem,
  WebhookRetryItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

export async function fetchWebhookEndpoints(): Promise<ApiResponse<WebhookEndpointItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhooksList);
  const items = extractSuperadminArray(res);
  if (items) {
    const normalized = items.map((item) => normalizeWebhookItem((item ?? {}) as Record<string, unknown>));
    const parsed = WebhookEndpointResponseSchema.array().safeParse(normalized);
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: parsed.success ? (parsed.data as WebhookEndpointItem[]) : normalized,
    };
  }
  return res as ApiResponse<WebhookEndpointItem[]>;
}

export async function createWebhookEndpoint(
  payload: WebhookCreatePayload,
  idempotencyKey: string,
): Promise<ApiResponse<WebhookEndpointItem>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookCreate, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      libraryId: 'platform-global',
      url: payload.url,
      description: payload.description,
      events: payload.events,
      enabled: payload.isActive ?? true,
    }),
    idempotencyKey,
  });
  if (!res.success) {
    return res as ApiResponse<WebhookEndpointItem>;
  }
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: normalizeWebhookItem(raw ?? { url: payload.url, description: payload.description, events: payload.events, enabled: payload.isActive }),
  };
}

export async function updateWebhookEndpoint(
  id: string,
  payload: Partial<WebhookCreatePayload>,
  idempotencyKey: string,
): Promise<ApiResponse<WebhookEndpointItem>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookUpdate(id), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...(payload.url !== undefined ? { url: payload.url } : {}),
      ...(payload.description !== undefined ? { description: payload.description } : {}),
      ...(payload.events !== undefined ? { events: payload.events } : {}),
      ...(payload.isActive !== undefined ? { enabled: payload.isActive } : {}),
    }),
    idempotencyKey,
  });
  if (!res.success) {
    return res as ApiResponse<WebhookEndpointItem>;
  }
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: normalizeWebhookItem(raw ?? { id, ...payload }),
  };
}

export async function deleteWebhookEndpoint(id: string, idempotencyKey: string): Promise<ApiResponse<{ id: string }>> {
  return apiFetch<{ id: string }>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookDelete(id), {
    method: 'DELETE',
    idempotencyKey,
  });
}

export async function testWebhookPing(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ statusCode: number; responseSnippet: string }>> {
  return apiFetch(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookTestPing(id), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    idempotencyKey,
  });
}

export async function fetchWebhookRetries(): Promise<ApiResponse<WebhookRetryItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookRetriesList);
  const items = extractSuperadminArray(res);
  if (items) {
    const normalized = items.map((item) => normalizeWebhookRetryItem((item ?? {}) as Record<string, unknown>));
    const parsed = WebhookRetryResponseSchema.array().safeParse(normalized);
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: parsed.success ? parsed.data : normalized,
    };
  }
  return res as ApiResponse<WebhookRetryItem[]>;
}

export async function triggerWebhookRetry(
  deliveryId: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ deliveryId: string; status: string }>> {
  return apiFetch(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookRetryTrigger(deliveryId), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    idempotencyKey,
  });
}

export async function fetchApiKeys(): Promise<ApiResponse<ApiKeyItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeysList);
  const items = extractSuperadminArray(res);
  if (items) {
    const normalized = items.map((item) => normalizeApiKeyItem((item ?? {}) as Record<string, unknown>));
    const parsed = ApiKeyResponseSchema.array().safeParse(normalized);
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: parsed.success ? (parsed.data as ApiKeyItem[]) : normalized,
    };
  }
  return res as ApiResponse<ApiKeyItem[]>;
}

export async function createApiKey(
  payload: ApiKeyCreatePayload,
  idempotencyKey: string,
): Promise<ApiResponse<ApiKeyCreatedResult>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeyCreate, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      libraryId: 'platform-global',
      label: payload.name,
      scopes: [payload.roleScope || 'read'],
      ipAllowlist: payload.ipAllowlist ?? [],
      rateLimitRpm: payload.rateLimitRpm,
    }),
    idempotencyKey,
  });
  if (!res.success) {
    return res as ApiResponse<ApiKeyCreatedResult>;
  }
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  const keyObj = ((raw?.keyItem as Record<string, unknown> | undefined) ?? raw ?? { label: payload.name, scopes: [payload.roleScope] });
  const keyItem = normalizeApiKeyItem(keyObj);
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: {
      keyItem,
      plainTextSecret: typeof raw?.plainTextSecret === 'string' ? raw.plainTextSecret : '',
    },
  };
}

export async function rotateApiKey(keyId: string, idempotencyKey: string): Promise<ApiResponse<ApiKeyCreatedResult>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeyRotate(keyId), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    idempotencyKey,
  });
  if (!res.success) {
    return res as ApiResponse<ApiKeyCreatedResult>;
  }
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  const keyObj = ((raw?.keyItem as Record<string, unknown> | undefined) ?? raw ?? { id: keyId });
  const keyItem = normalizeApiKeyItem(keyObj);
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: {
      keyItem,
      plainTextSecret: typeof raw?.plainTextSecret === 'string' ? raw.plainTextSecret : '',
    },
  };
}

export async function revokeApiKey(keyId: string, idempotencyKey: string): Promise<ApiResponse<{ keyId: string; status: string }>> {
  return apiFetch(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeyRevoke(keyId), {
    method: 'DELETE',
    idempotencyKey,
  });
}

export async function fetchRateLimits(): Promise<ApiResponse<RateLimitPolicy>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.rateLimitsGet);
  if (!res.success) {
    return res as ApiResponse<RateLimitPolicy>;
  }
  const items = extractSuperadminArray(res);
  const first = items ? ((items[0] ?? {}) as Record<string, unknown>) : ((res.data ?? {}) as Record<string, unknown>);
  const candidate: RateLimitPolicy = {
    requestsPerMinute: Number(first.requestsPerMinute ?? 0),
    dailyQuota: Number(first.dailyQuota ?? 0),
    burstLimit: Number(first.burstLimit ?? 0),
    enforceIpAllowlist: Boolean(first.enforceIpAllowlist ?? false),
    globalIpAllowlist: Array.isArray(first.globalIpAllowlist) ? (first.globalIpAllowlist as string[]) : [],
  };
  const parsed = RateLimitPolicyResponseSchema.safeParse(candidate);
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: parsed.success ? parsed.data : candidate,
  };
}

export async function updateRateLimits(
  payload: RateLimitPolicy,
  idempotencyKey: string,
): Promise<ApiResponse<RateLimitPolicy>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.rateLimitsUpdate, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      planCode: 'ENTERPRISE',
      requestsPerMinute: payload.requestsPerMinute,
      dailyQuota: payload.dailyQuota,
      burstLimit: payload.burstLimit,
      enforceIpAllowlist: payload.enforceIpAllowlist,
      globalIpAllowlist: payload.globalIpAllowlist,
    }),
    idempotencyKey,
  });
  if (!res.success) {
    return res as ApiResponse<RateLimitPolicy>;
  }
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: {
      requestsPerMinute: Number(raw?.requestsPerMinute ?? payload.requestsPerMinute),
      dailyQuota: Number(raw?.dailyQuota ?? payload.dailyQuota),
      burstLimit: Number(raw?.burstLimit ?? payload.burstLimit),
      enforceIpAllowlist:
        typeof raw?.enforceIpAllowlist === 'boolean' ? raw.enforceIpAllowlist : payload.enforceIpAllowlist,
      globalIpAllowlist: Array.isArray(raw?.globalIpAllowlist)
        ? (raw.globalIpAllowlist as string[])
        : payload.globalIpAllowlist,
    },
  };
}
