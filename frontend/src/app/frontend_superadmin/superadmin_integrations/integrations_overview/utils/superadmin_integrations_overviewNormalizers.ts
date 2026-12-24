// utils/superadmin_integrations_overviewNormalizers.ts
// RESPONSIBILITY: Pure response normalization helpers for integration gateways, logs, and entitlements (Rule 75 <= 120L).
import { toFrontendEntitlementKey } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/utils/superadmin_integrations_providerKeyHelpers';
import type {
  IntegrationGatewayItem,
  IntegrationLogItem,
  PlanEntitlementItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

export function normalizeGatewayItem(raw: Record<string, unknown>): IntegrationGatewayItem {
  const providerKey = String(raw.providerKey ?? raw.id ?? '');
  const isEnabled = typeof raw.isEnabled === 'boolean' ? raw.isEnabled : Boolean(raw.enabled ?? false);
  const envRaw = String(raw.environment ?? 'SANDBOX').toLowerCase();
  const environment = (envRaw === 'production' ? 'Production' : 'Sandbox') as IntegrationGatewayItem['environment'];
  return {
    id: String(raw.id ?? (providerKey ? `gw_${providerKey.toLowerCase()}` : '')),
    name: String(raw.name ?? providerKey.replace(/_/g, ' ')),
    category: (raw.category as IntegrationGatewayItem['category']) ?? 'payment',
    providerKey: providerKey.toLowerCase(),
    status: (raw.status as IntegrationGatewayItem['status']) ?? (isEnabled ? 'connected' : 'disconnected'),
    environment,
    lastPing: String(raw.lastPing ?? raw.updatedAt ?? 'Never'),
    isEnabled,
    credentialsMasked: (raw.credentialsMasked as Record<string, string>) ?? {},
    notes: typeof raw.notes === 'string' ? raw.notes : undefined,
  };
}

export function normalizeLogItem(raw: Record<string, unknown>): IntegrationLogItem {
  const rawMethod = String(raw.method ?? 'POST').toUpperCase();
  const method = (['GET', 'POST', 'PATCH', 'DELETE'].includes(rawMethod) ? rawMethod : 'POST') as IntegrationLogItem['method'];
  return {
    id: String(raw.id ?? ''),
    timestamp: String(raw.timestamp ?? raw.occurredAt ?? raw.createdAt ?? ''),
    provider: String(raw.provider ?? raw.providerKey ?? ''),
    category: String(raw.category ?? 'payment'),
    direction: raw.direction === 'inbound' ? 'inbound' : 'outbound',
    method,
    endpoint: String(raw.endpoint ?? '/webhook'),
    statusCode: typeof raw.statusCode === 'number' ? raw.statusCode : Number(raw.statusCode ?? 0),
    latencyMs: typeof raw.latencyMs === 'number' ? raw.latencyMs : Number(raw.latencyMs ?? 0),
    requestId: String(raw.requestId ?? raw.id ?? ''),
    requestPayload:
      typeof raw.requestPayload === 'string'
        ? raw.requestPayload
        : JSON.stringify(raw.requestPayload ?? {}),
    responsePayload:
      typeof raw.responsePayload === 'string'
        ? raw.responsePayload
        : JSON.stringify(raw.responsePayload ?? {}),
  };
}

export function groupBackendEntitlements(items: unknown[]): PlanEntitlementItem[] {
  const byPlan = new Map<string, PlanEntitlementItem>();
  for (const rawItem of items) {
    const row = (rawItem ?? {}) as Record<string, unknown>;
    if ('allowedProviders' in row && 'planId' in row) {
      byPlan.set(String(row.planId), row as unknown as PlanEntitlementItem);
      continue;
    }
    const planCode = String(row.planCode ?? '').toUpperCase();
    if (!planCode) continue;
    const providerKey = toFrontendEntitlementKey(String(row.providerKey ?? ''));
    if (!providerKey) continue;
    const allowed = Boolean(row.allowed ?? false);
    const existing = byPlan.get(planCode) ?? {
      planId: planCode,
      planName:
        planCode === 'ENTERPRISE'
          ? 'Enterprise Plan'
          : planCode === 'PRO'
            ? 'Growth / Pro Plan'
            : planCode === 'FREE'
              ? 'Free Plan'
              : 'Starter Plan',
      tier:
        planCode === 'ENTERPRISE'
          ? 'Enterprise'
          : planCode === 'PRO'
            ? 'Growth'
            : planCode === 'FREE'
              ? 'Free'
              : 'Starter',
      allowedProviders: {},
    };
    existing.allowedProviders[providerKey] = allowed;
    byPlan.set(planCode, existing);
  }
  return Array.from(byPlan.values());
}
