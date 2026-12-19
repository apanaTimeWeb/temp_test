// api/superadmin_integrations_overview.query_keys.ts
// Session-scoped TanStack Query key factory for surgical cache invalidation.

export interface IntegrationsQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin_integrations_overview'] as const;
const scopeParts = (s: IntegrationsQueryScope) => [s.tenantId ?? 'platform', s.branchId ?? 'all', s.userId ?? 'anon'] as const;

export const SUPERADMIN_INTEGRATIONS_OVERVIEW_KEYS = {
  all: BASE,
  summary: () => [...BASE, 'summary'] as const,
  gateways: () => [...BASE, 'gateways'] as const,
  gatewayDetail: (id: string) => [...BASE, 'gateways', id] as const,
  webhooks: () => [...BASE, 'webhooks'] as const,
  webhookRetries: () => [...BASE, 'webhook_retries'] as const,
  apiKeys: () => [...BASE, 'api_keys'] as const,
  rateLimits: () => [...BASE, 'rate_limits'] as const,
  logs: (filters?: Record<string, unknown>) => [...BASE, 'logs', filters ?? {}] as const,
  entitlements: () => [...BASE, 'entitlements'] as const,
  libraries: () => [...BASE, 'libraries'] as const,
  scopedAll: (s: IntegrationsQueryScope) => [...BASE, ...scopeParts(s)] as const,
  scopedSummary: (s: IntegrationsQueryScope) => [...BASE, ...scopeParts(s), 'summary'] as const,
  scopedGateways: (s: IntegrationsQueryScope) => [...BASE, ...scopeParts(s), 'gateways'] as const,
  scopedWebhooks: (s: IntegrationsQueryScope) => [...BASE, ...scopeParts(s), 'webhooks'] as const,
  scopedWebhookRetries: (s: IntegrationsQueryScope) => [...BASE, ...scopeParts(s), 'webhook_retries'] as const,
  scopedApiKeys: (s: IntegrationsQueryScope) => [...BASE, ...scopeParts(s), 'api_keys'] as const,
  scopedRateLimits: (s: IntegrationsQueryScope) => [...BASE, ...scopeParts(s), 'rate_limits'] as const,
  scopedLogs: (s: IntegrationsQueryScope, filters?: Record<string, unknown>) => [...BASE, ...scopeParts(s), 'logs', filters ?? {}] as const,
  scopedEntitlements: (s: IntegrationsQueryScope) => [...BASE, ...scopeParts(s), 'entitlements'] as const,
  scopedLibraries: (s: IntegrationsQueryScope) => [...BASE, ...scopeParts(s), 'libraries'] as const,
} as const;
