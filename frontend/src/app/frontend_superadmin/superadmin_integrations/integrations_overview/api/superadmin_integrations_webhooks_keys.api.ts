import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';

function normalizeWebhookItem(raw: Record<string, unknown>): WebhookEndpointItem {
  return {
    id: String(raw.id ?? ''),
    url: String(raw.url ?? ''),
    description: String(raw.description ?? raw.libraryId ?? 'Platform webhook'),
    events: Array.isArray(raw.events) ? (raw.events as WebhookEndpointItem['events']) : [],
    secretMasked: String(raw.secretMasked ?? 'whsec_••••••••••••••••'),
    isActive: typeof raw.isActive === 'boolean' ? raw.isActive : Boolean(raw.enabled ?? true),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    lastDeliveredAt: String(raw.lastDeliveredAt ?? 'Never'),
    successRate: String(raw.successRate ?? '100%'),
  };
}

function normalizeWebhookRetryItem(raw: Record<string, unknown>): WebhookRetryItem {
  return {
    id: String(raw.id ?? ''),
    webhookId: String(raw.webhookId ?? raw.endpointId ?? ''),
    eventName: String(raw.eventName ?? raw.eventType ?? 'webhook.event'),
    targetUrl: String(raw.targetUrl ?? ''),
    statusCode: typeof raw.statusCode === 'number' ? raw.statusCode : 500,
    errorMessage: String(raw.errorMessage ?? raw.status ?? 'Delivery failed'),
    attemptsCount: typeof raw.attemptsCount === 'number' ? raw.attemptsCount : (typeof raw.attemptCount === 'number' ? raw.attemptCount : 1),
    maxAttempts: typeof raw.maxAttempts === 'number' ? raw.maxAttempts : 5,
    lastAttemptAt: String(raw.lastAttemptAt ?? new Date().toISOString()),
    payloadSnippet: String(raw.payloadSnippet ?? '{}'),
  };
}

function normalizeApiKeyItem(raw: Record<string, unknown>): ApiKeyItem {
  const prefix = String(raw.prefix ?? raw.keyPrefix ?? 'libos_live');
  const statusRaw = String(raw.status ?? 'active').toLowerCase();
  const status = (statusRaw === 'revoked' ? 'revoked' : statusRaw === 'expired' ? 'expired' : 'active') as ApiKeyItem['status'];
  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? raw.label ?? 'Platform Key'),
    prefix,
    maskedKey: String(raw.maskedKey ?? `${prefix}••••••••••••`),
    roleScope: String(raw.roleScope ?? (Array.isArray(raw.scopes) ? raw.scopes.join(', ') : 'read')),
    status,
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    lastUsedAt: String(raw.lastUsedAt ?? 'Never'),
    ipAllowlist: Array.isArray(raw.ipAllowlist) ? (raw.ipAllowlist as string[]) : [],
    rateLimitRpm: typeof raw.rateLimitRpm === 'number' ? raw.rateLimitRpm : 300,
  };
}
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/config/superadmin_integrations_overview.url_config';
import {
  MOCK_API_KEYS,
  MOCK_RATE_LIMIT_POLICY,
  MOCK_WEBHOOK_RETRIES,
  MOCK_WEBHOOKS,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/mocks/fixtures/superadmin_integrations_overview.fixtures';
import type {
  ApiKeyCreatePayload,
  ApiKeyCreatedResult,
  ApiKeyItem,
  RateLimitPolicy,
  WebhookCreatePayload,
  WebhookEndpointItem,
  WebhookRetryItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

let fallbackWebhooks: WebhookEndpointItem[] = [...MOCK_WEBHOOKS.map((w) => ({ ...w }))];
let fallbackWebhookRetries: WebhookRetryItem[] = [...MOCK_WEBHOOK_RETRIES.map((r) => ({ ...r }))];
let fallbackApiKeys: ApiKeyItem[] = [...MOCK_API_KEYS.map((k) => ({ ...k }))];
let fallbackRateLimits: RateLimitPolicy = { ...MOCK_RATE_LIMIT_POLICY, globalIpAllowlist: [...MOCK_RATE_LIMIT_POLICY.globalIpAllowlist] };

export async function fetchWebhookEndpoints(): Promise<ApiResponse<WebhookEndpointItem[]>> {
  try {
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
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    return { success: true, data: fallbackWebhooks, message: 'Webhooks loaded', requestId: 'req_wh_fb' };
  }
}

export async function createWebhookEndpoint(
  payload: WebhookCreatePayload,
  idempotencyKey: string
): Promise<ApiResponse<WebhookEndpointItem>> {
  try {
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
    const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: normalizeWebhookItem(raw ?? { url: payload.url, description: payload.description, events: payload.events, enabled: payload.isActive }),
    };
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    const newWh: WebhookEndpointItem = {
      id: `wh_${Date.now()}`,
      url: payload.url,
      description: payload.description,
      events: payload.events,
      secretMasked: `whsec_••••••••••••••••${Math.random().toString(36).substring(2, 6)}`,
      isActive: payload.isActive ?? true,
      createdAt: new Date().toISOString(),
      lastDeliveredAt: 'Never',
      successRate: '100%',
    };
    fallbackWebhooks = [newWh, ...fallbackWebhooks];
    return { success: true, data: newWh, message: 'Webhook endpoint registered successfully', requestId: `req_wh_create_${newWh.id}` };
  }
}

export async function deleteWebhookEndpoint(id: string, idempotencyKey: string): Promise<ApiResponse<{ id: string }>> {
  try {
    return await apiFetch<{ id: string }>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookDelete(id), { method: 'DELETE', idempotencyKey });
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    fallbackWebhooks = fallbackWebhooks.filter((w) => w.id !== id);
    return { success: true, data: { id }, message: 'Webhook endpoint removed', requestId: `req_wh_del_${id}` };
  }
}

export async function testWebhookPing(
  id: string,
  idempotencyKey: string
): Promise<ApiResponse<{ statusCode: number; responseSnippet: string }>> {
  try {
    return await apiFetch(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookTestPing(id), { method: 'POST', idempotencyKey });
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    return { success: true, data: { statusCode: 200, responseSnippet: '{"ok":true}' }, message: 'Webhook test ping succeeded (HTTP 200 OK)', requestId: `req_wh_ping_${id}` };
  }
}

export async function fetchWebhookRetries(): Promise<ApiResponse<WebhookRetryItem[]>> {
  try {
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
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    return { success: true, data: fallbackWebhookRetries, message: 'Webhook retries loaded', requestId: 'req_retries_fb' };
  }
}

export async function triggerWebhookRetry(
  deliveryId: string,
  idempotencyKey: string
): Promise<ApiResponse<{ deliveryId: string; status: string }>> {
  try {
    return await apiFetch(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookRetryTrigger(deliveryId), { method: 'POST', idempotencyKey });
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    fallbackWebhookRetries = fallbackWebhookRetries.filter((r) => r.id !== deliveryId);
    return { success: true, data: { deliveryId, status: 'success' }, message: 'Webhook redelivered successfully (Status: 200 OK)', requestId: `req_retry_${deliveryId}` };
  }
}

export async function fetchApiKeys(): Promise<ApiResponse<ApiKeyItem[]>> {
  try {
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
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    return { success: true, data: fallbackApiKeys, message: 'API keys loaded', requestId: 'req_keys_fb' };
  }
}

export async function createApiKey(
  payload: ApiKeyCreatePayload,
  idempotencyKey: string
): Promise<ApiResponse<ApiKeyCreatedResult>> {
  try {
    const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeyCreate, {
      method: 'POST',
      body: JSON.stringify({
        libraryId: 'platform-global',
        label: payload.name,
        scopes: [payload.roleScope || 'read'],
      }),
      idempotencyKey,
    });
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
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    const plainSecret = `pk_live_${Math.random().toString(36).substring(2, 10)}${Math.random().toString(36).substring(2, 15)}`;
    const newKey: ApiKeyItem = {
      id: `key_${Date.now()}`,
      name: payload.name,
      prefix: plainSecret.slice(0, 12),
      maskedKey: `${plainSecret.slice(0, 12)}••••••••••••${plainSecret.slice(-4)}`,
      roleScope: payload.roleScope,
      status: 'active',
      createdAt: new Date().toISOString(),
      lastUsedAt: 'Just now',
      ipAllowlist: payload.ipAllowlist ?? [],
      rateLimitRpm: payload.rateLimitRpm ?? 300,
    };
    fallbackApiKeys = [newKey, ...fallbackApiKeys];
    return { success: true, data: { keyItem: newKey, plainTextSecret: plainSecret }, message: 'API key generated. Copy this secret now as it will never be displayed again.', requestId: `req_key_create_${newKey.id}` };
  }
}

export async function rotateApiKey(keyId: string, idempotencyKey: string): Promise<ApiResponse<ApiKeyCreatedResult>> {
  try {
    const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeyRotate(keyId), { method: 'POST', idempotencyKey });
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
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    const plainSecret = `pk_live_rot_${Math.random().toString(36).substring(2, 14)}`;
    const idx = fallbackApiKeys.findIndex((k) => k.id === keyId);
    if (idx !== -1) {
      fallbackApiKeys[idx] = { ...fallbackApiKeys[idx], prefix: plainSecret.slice(0, 12), maskedKey: `${plainSecret.slice(0, 12)}••••••••••••${plainSecret.slice(-4)}` };
    }
    const rotatedKey = fallbackApiKeys[idx] || fallbackApiKeys[0];
    return { success: true, data: { keyItem: rotatedKey, plainTextSecret: plainSecret }, message: 'API key rotated successfully. The previous key will expire in 24 hours.', requestId: `req_rotate_${keyId}` };
  }
}

export async function revokeApiKey(keyId: string, idempotencyKey: string): Promise<ApiResponse<{ keyId: string; status: string }>> {
  try {
    return await apiFetch(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeyRevoke(keyId), { method: 'DELETE', idempotencyKey });
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    const idx = fallbackApiKeys.findIndex((k) => k.id === keyId);
    if (idx !== -1) fallbackApiKeys[idx] = { ...fallbackApiKeys[idx], status: 'revoked' };
    return { success: true, data: { keyId, status: 'revoked' }, message: 'API key revoked immediately and access suspended', requestId: `req_revoke_${keyId}` };
  }
}

export async function fetchRateLimits(): Promise<ApiResponse<RateLimitPolicy>> {
  try {
    const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.rateLimitsGet);
    const items = extractSuperadminArray(res);
    if (items) {
      const first = (items[0] ?? {}) as Record<string, unknown>;
      return {
        ...(res as ApiResponse<unknown>),
        success: true,
        data: {
          requestsPerMinute: Number(first.requestsPerMinute ?? MOCK_RATE_LIMIT_POLICY.requestsPerMinute),
          dailyQuota: Number(first.dailyQuota ?? MOCK_RATE_LIMIT_POLICY.dailyQuota),
          burstLimit: Number(first.burstLimit ?? MOCK_RATE_LIMIT_POLICY.burstLimit),
          enforceIpAllowlist: Boolean(first.enforceIpAllowlist ?? MOCK_RATE_LIMIT_POLICY.enforceIpAllowlist),
          globalIpAllowlist: Array.isArray(first.globalIpAllowlist)
            ? (first.globalIpAllowlist as string[])
            : [],
        },
      };
    }
    return res as ApiResponse<RateLimitPolicy>;
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    return { success: true, data: fallbackRateLimits, message: 'Rate limits loaded', requestId: 'req_ratelimits_fb' };
  }
}

export async function updateRateLimits(payload: RateLimitPolicy, idempotencyKey: string): Promise<ApiResponse<RateLimitPolicy>> {
  try {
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
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    fallbackRateLimits = { ...payload };
    return { success: true, data: fallbackRateLimits, message: 'Rate limits & IP allowlist updated successfully', requestId: 'req_ratelimits_update' };
  }
}
