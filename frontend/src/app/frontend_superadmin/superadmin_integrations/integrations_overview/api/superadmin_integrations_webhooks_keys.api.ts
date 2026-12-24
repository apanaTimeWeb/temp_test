// api/superadmin_integrations_webhooks_keys.api.ts
// API client functions for webhooks and webhook delivery retries (<=200 lines).
import { StatusCodes } from 'http-status-codes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import {
  extractIntegrationsArray,
  unwrapIntegrationsRecord,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_overviewEnvelope';
import {
  normalizeWebhookItem,
  normalizeWebhookRetryItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_webhooks_keysNormalizers';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/config/superadmin_integrations_overview.url_config';
import {
  WebhookEndpointResponseSchema,
  WebhookRetryResponseSchema,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/schemas/superadmin_integrations_overview.schema';
import type {
  WebhookCreatePayload,
  WebhookEndpointItem,
  WebhookRetryItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

export async function fetchWebhookEndpoints(): Promise<ApiResponse<WebhookEndpointItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhooksList);
  const items = extractIntegrationsArray(res);
  if (items) {
    const normalized = items.map((item) => normalizeWebhookItem((item ?? {}) as Record<string, unknown>));
    const parsed = WebhookEndpointResponseSchema.array().safeParse(normalized);
    return { ...(res as ApiResponse<unknown>), success: true, data: parsed.success ? (parsed.data as WebhookEndpointItem[]) : normalized };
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
  if (!res.success) return res as ApiResponse<WebhookEndpointItem>;
  const raw = unwrapIntegrationsRecord(res);
  if (!raw) {
    return { success: false, message: 'Empty webhook creation response', data: null, error: 'INVALID_RESPONSE', errorCode: 'INTEGRATIONS.INVALID_RESPONSE', statusCode: StatusCodes.BAD_GATEWAY, requestId: res.requestId ?? '' };
  }
  return {
    ...(res as ApiResponse<unknown>),
    success: true,
    data: normalizeWebhookItem(raw),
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
  if (!res.success) return res as ApiResponse<WebhookEndpointItem>;
  const raw = unwrapIntegrationsRecord(res);
  if (!raw) {
    return { success: false, message: 'Empty webhook update response', data: null, error: 'INVALID_RESPONSE', errorCode: 'INTEGRATIONS.INVALID_RESPONSE', statusCode: StatusCodes.BAD_GATEWAY, requestId: res.requestId ?? '' };
  }
  return { ...(res as ApiResponse<unknown>), success: true, data: normalizeWebhookItem(raw) };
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
  return apiFetch<{ statusCode: number; responseSnippet: string }>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookTestPing(id), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    idempotencyKey,
  });
}

export async function fetchWebhookRetries(): Promise<ApiResponse<WebhookRetryItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookRetriesList);
  const items = extractIntegrationsArray(res);
  if (items) {
    const normalized = items.map((item) => normalizeWebhookRetryItem((item ?? {}) as Record<string, unknown>));
    const parsed = WebhookRetryResponseSchema.array().safeParse(normalized);
    return { ...(res as ApiResponse<unknown>), success: true, data: parsed.success ? parsed.data : normalized };
  }
  return res as ApiResponse<WebhookRetryItem[]>;
}

export async function triggerWebhookRetry(
  deliveryId: string,
  idempotencyKey: string,
): Promise<ApiResponse<{ deliveryId: string; status: string }>> {
  return apiFetch<{ deliveryId: string; status: string }>(SUPERADMIN_INTEGRATIONS_OVERVIEW_API.webhookRetryTrigger(deliveryId), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    idempotencyKey,
  });
}
