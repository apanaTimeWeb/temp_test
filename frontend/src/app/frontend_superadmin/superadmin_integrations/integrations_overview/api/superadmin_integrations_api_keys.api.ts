// api/superadmin_integrations_api_keys.api.ts
// API client functions for API keys and rate-limit policies (<=200 lines).
import { StatusCodes } from 'http-status-codes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import {
  extractIntegrationsArray,
  unwrapIntegrationsRecord,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_overviewEnvelope';
import { normalizeApiKeyItem } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_webhooks_keysNormalizers';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/config/superadmin_integrations_overview.url_config';
import {
  ApiKeyResponseSchema,
  RateLimitPolicyResponseSchema,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/schemas/superadmin_integrations_overview.schema';
import type {
  ApiKeyCreatePayload,
  ApiKeyCreatedResult,
  ApiKeyItem,
  RateLimitPolicy,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

export async function fetchApiKeys(): Promise<ApiResponse<ApiKeyItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeysList);
  const items = extractIntegrationsArray(res);
  if (items) {
    const normalized = items.map((item) => normalizeApiKeyItem((item ?? {}) as Record<string, unknown>));
    const parsed = ApiKeyResponseSchema.array().safeParse(normalized);
    return { ...(res as ApiResponse<unknown>), success: true, data: parsed.success ? (parsed.data as ApiKeyItem[]) : normalized };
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
  if (!res.success) return res as ApiResponse<ApiKeyCreatedResult>;
  const raw = unwrapIntegrationsRecord(res);
  if (!raw) {
    return { success: false, message: 'Empty API key response', data: null, error: 'INVALID_RESPONSE', errorCode: 'INTEGRATIONS.INVALID_RESPONSE', statusCode: StatusCodes.BAD_GATEWAY, requestId: res.requestId ?? '' };
  }
  const keyObj = (raw.keyItem as Record<string, unknown> | undefined) ?? raw;
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: { keyItem: normalizeApiKeyItem(keyObj), plainTextSecret: typeof raw.plainTextSecret === 'string' ? raw.plainTextSecret : '' },
  };
}

export async function rotateApiKey(keyId: string, idempotencyKey: string): Promise<ApiResponse<ApiKeyCreatedResult>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeyRotate(keyId), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    idempotencyKey,
  });
  if (!res.success) return res as ApiResponse<ApiKeyCreatedResult>;
  const raw = unwrapIntegrationsRecord(res);
  if (!raw) {
    return { success: false, message: 'Empty API key rotation response', data: null, error: 'INVALID_RESPONSE', errorCode: 'INTEGRATIONS.INVALID_RESPONSE', statusCode: StatusCodes.BAD_GATEWAY, requestId: res.requestId ?? '' };
  }
  const keyObj = (raw.keyItem as Record<string, unknown> | undefined) ?? raw;
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: { keyItem: normalizeApiKeyItem(keyObj), plainTextSecret: typeof raw.plainTextSecret === 'string' ? raw.plainTextSecret : '' },
  };
}

export async function revokeApiKey(keyId: string, idempotencyKey: string): Promise<ApiResponse<{ keyId: string; status: string }>> {
  return apiFetch<{ keyId: string; status: string }>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.apiKeyRevoke(keyId), {
    method: 'DELETE',
    idempotencyKey,
  });
}

export async function fetchRateLimits(): Promise<ApiResponse<RateLimitPolicy>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.rateLimitsGet);
  if (!res.success) return res as ApiResponse<RateLimitPolicy>;
  const items = extractIntegrationsArray(res);
  const first = items ? ((items[0] ?? {}) as Record<string, unknown>) : (unwrapIntegrationsRecord(res) ?? {});
  const candidate: RateLimitPolicy = {
    requestsPerMinute: Number(first.requestsPerMinute ?? 0),
    dailyQuota: Number(first.dailyQuota ?? 0),
    burstLimit: Number(first.burstLimit ?? 0),
    enforceIpAllowlist: Boolean(first.enforceIpAllowlist ?? false),
    globalIpAllowlist: Array.isArray(first.globalIpAllowlist) ? (first.globalIpAllowlist as string[]) : [],
  };
  const parsed = RateLimitPolicyResponseSchema.safeParse(candidate);
  return { ...(res as ApiResponse<unknown>), success: true, data: parsed.success ? parsed.data : candidate };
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
  if (!res.success) return res as ApiResponse<RateLimitPolicy>;
  const raw = unwrapIntegrationsRecord(res);
  if (!raw) {
    return { success: false, message: 'Empty rate limit update response', data: null, error: 'INVALID_RESPONSE', errorCode: 'INTEGRATIONS.INVALID_RESPONSE', statusCode: StatusCodes.BAD_GATEWAY, requestId: res.requestId ?? '' };
  }
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: {
      requestsPerMinute: Number(raw.requestsPerMinute ?? payload.requestsPerMinute),
      dailyQuota: Number(raw.dailyQuota ?? payload.dailyQuota),
      burstLimit: Number(raw.burstLimit ?? payload.burstLimit),
      enforceIpAllowlist: typeof raw.enforceIpAllowlist === 'boolean' ? raw.enforceIpAllowlist : payload.enforceIpAllowlist,
      globalIpAllowlist: Array.isArray(raw.globalIpAllowlist) ? (raw.globalIpAllowlist as string[]) : payload.globalIpAllowlist,
    },
  };
}
