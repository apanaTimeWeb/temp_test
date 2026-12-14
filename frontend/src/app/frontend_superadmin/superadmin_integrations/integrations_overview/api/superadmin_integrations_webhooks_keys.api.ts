import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  normalizeApiKeyItem,
  normalizeWebhookItem,
  normalizeWebhookRetryItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_webhooks_keysNormalizers';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/config/superadmin_integrations_overview.url_config';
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
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items.map((item) => normalizeWebhookItem((item ?? {}) as Record<string, unknown>)),
    };
  }
  return res as ApiResponse<WebhookEndpointItem[]>;
}

export async function createWebhookEndpoint(
  payload: WebhookCreatePayload,
  idempotencyKey: string
): Promise<ApiResponse<WebhookEndpointItem>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookCreate, {
    method: 'POST',
    body: JSON.stringify({
      libraryId: 'platform-global',
      url: payload.url,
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

export async function deleteWebhookEndpoint(id: string, idempotencyKey: string): Promise<ApiResponse<{ id: string }>> {
  return apiFetch<{ id: string }>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookDelete(id), { method: 'DELETE', idempotencyKey });
}

export async function testWebhookPing(
  id: string,
  idempotencyKey: string
): Promise<ApiResponse<{ statusCode: number; responseSnippet: string }>> {
  return apiFetch(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookTestPing(id), { method: 'POST', idempotencyKey });
}

export async function fetchWebhookRetries(): Promise<ApiResponse<WebhookRetryItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookRetriesList);
  const items = extractSuperadminArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items.map((item) => normalizeWebhookRetryItem((item ?? {}) as Record<string, unknown>)),
    };
  }
  return res as ApiResponse<WebhookRetryItem[]>;
}

export async function triggerWebhookRetry(
  deliveryId: string,
  idempotencyKey: string
): Promise<ApiResponse<{ deliveryId: string; status: string }>> {
  return apiFetch(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookRetryTrigger(deliveryId), { method: 'POST', idempotencyKey });
}

export async function fetchApiKeys(): Promise<ApiResponse<ApiKeyItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeysList);
  const items = extractSuperadminArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items.map((item) => normalizeApiKeyItem((item ?? {}) as Record<string, unknown>)),
    };
  }
  return res as ApiResponse<ApiKeyItem[]>;
}

export async function createApiKey(
  payload: ApiKeyCreatePayload,
  idempotencyKey: string
): Promise<ApiResponse<ApiKeyCreatedResult>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeyCreate, {
    method: 'POST',
    body: JSON.stringify({
      libraryId: 'platform-global',
      label: payload.name,
      scopes: [payload.roleScope || 'read'],
    }),
    idempotencyKey,
  });
  if (!res.success) {
    return res as ApiResponse<ApiKeyCreatedResult>;
  }
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  const keyItem = normalizeApiKeyItem(raw ?? { label: payload.name, scopes: [payload.roleScope] });
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: {
      keyItem,
      plainTextSecret: String(raw?.plainTextSecret ?? `${keyItem.prefix}_generated`),
    },
  };
}

export async function rotateApiKey(keyId: string, idempotencyKey: string): Promise<ApiResponse<ApiKeyCreatedResult>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeyRotate(keyId), { method: 'POST', idempotencyKey });
  if (!res.success) {
    return res as ApiResponse<ApiKeyCreatedResult>;
  }
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  const keyItem = normalizeApiKeyItem(raw ?? { id: keyId });
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: {
      keyItem,
      plainTextSecret: String(raw?.plainTextSecret ?? `${keyItem.prefix}_rotated`),
    },
  };
}

export async function revokeApiKey(keyId: string, idempotencyKey: string): Promise<ApiResponse<{ keyId: string; status: string }>> {
  return apiFetch(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeyRevoke(keyId), { method: 'DELETE', idempotencyKey });
}

export async function fetchRateLimits(): Promise<ApiResponse<RateLimitPolicy>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.rateLimitsGet);
  const items = extractSuperadminArray(res);
  if (items) {
    const first = (items[0] ?? {}) as Record<string, unknown>;
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: {
        requestsPerMinute: Number(first.requestsPerMinute ?? 0),
        dailyQuota: Number(first.dailyQuota ?? 0),
        burstLimit: Number(first.burstLimit ?? 0),
        enforceIpAllowlist: Boolean(first.enforceIpAllowlist ?? false),
        globalIpAllowlist: Array.isArray(first.globalIpAllowlist)
          ? (first.globalIpAllowlist as string[])
          : [],
      },
    };
  }
  return res as ApiResponse<RateLimitPolicy>;
}

export async function updateRateLimits(payload: RateLimitPolicy, idempotencyKey: string): Promise<ApiResponse<RateLimitPolicy>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.rateLimitsUpdate, {
    method: 'PUT',
    body: JSON.stringify({
      planCode: 'ENTERPRISE',
      requestsPerMinute: payload.requestsPerMinute,
      burstLimit: payload.burstLimit,
    }),
    idempotencyKey,
  });
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: {
      ...payload,
      requestsPerMinute: Number(raw?.requestsPerMinute ?? payload.requestsPerMinute),
      burstLimit: Number(raw?.burstLimit ?? payload.burstLimit),
    },
  };
}
