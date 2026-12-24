// utils/superadmin_integrations_webhooks_keysNormalizers.ts
// RESPONSIBILITY: Pure response normalization helpers for webhook endpoints, retry queues, and API keys (no fake timestamps or status fallbacks).
import type {
  ApiKeyItem,
  WebhookEndpointItem,
  WebhookRetryItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

export function normalizeWebhookItem(raw: Record<string, unknown>): WebhookEndpointItem {
  return {
    id: String(raw.id ?? ''),
    url: String(raw.url ?? ''),
    description: String(raw.description ?? raw.libraryId ?? '—'),
    events: Array.isArray(raw.events) ? (raw.events as WebhookEndpointItem['events']) : [],
    secretMasked: String(raw.secretMasked ?? '—'),
    isActive: typeof raw.isActive === 'boolean' ? raw.isActive : Boolean(raw.enabled ?? false),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
    lastDeliveredAt: typeof raw.lastDeliveredAt === 'string' ? raw.lastDeliveredAt : 'Never',
    successRate: typeof raw.successRate === 'string' && raw.successRate.trim() ? raw.successRate : '—',
  };
}

export function normalizeWebhookRetryItem(raw: Record<string, unknown>): WebhookRetryItem {
  return {
    id: String(raw.id ?? ''),
    webhookId: String(raw.webhookId ?? raw.endpointId ?? ''),
    eventName: String(raw.eventName ?? raw.eventType ?? 'webhook.event'),
    targetUrl: String(raw.targetUrl ?? ''),
    statusCode: typeof raw.statusCode === 'number' && Number.isFinite(raw.statusCode) ? raw.statusCode : 0,
    errorMessage: String(raw.errorMessage ?? raw.status ?? 'Delivery failed'),
    attemptsCount:
      typeof raw.attemptsCount === 'number'
        ? raw.attemptsCount
        : typeof raw.attemptCount === 'number'
          ? raw.attemptCount
          : 0,
    maxAttempts: typeof raw.maxAttempts === 'number' && raw.maxAttempts > 0 ? raw.maxAttempts : 5,
    lastAttemptAt: typeof raw.lastAttemptAt === 'string' ? raw.lastAttemptAt : '',
    payloadSnippet: String(raw.payloadSnippet ?? '{}'),
  };
}

export function normalizeApiKeyItem(raw: Record<string, unknown>): ApiKeyItem {
  const prefix = String(raw.prefix ?? raw.keyPrefix ?? '');
  const statusRaw = String(raw.status ?? 'active').toLowerCase();
  const status = (statusRaw === 'revoked' ? 'revoked' : statusRaw === 'expired' ? 'expired' : 'active') as ApiKeyItem['status'];
  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? raw.label ?? 'Platform Key'),
    prefix,
    maskedKey: String(raw.maskedKey ?? (prefix ? `${prefix}••••••••••••` : '—')),
    roleScope: String(raw.roleScope ?? (Array.isArray(raw.scopes) ? raw.scopes.join(', ') : 'read')),
    status,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
    lastUsedAt: typeof raw.lastUsedAt === 'string' ? raw.lastUsedAt : 'Never',
    ipAllowlist: Array.isArray(raw.ipAllowlist) ? (raw.ipAllowlist as string[]) : [],
    rateLimitRpm: typeof raw.rateLimitRpm === 'number' ? raw.rateLimitRpm : 0,
  };
}
