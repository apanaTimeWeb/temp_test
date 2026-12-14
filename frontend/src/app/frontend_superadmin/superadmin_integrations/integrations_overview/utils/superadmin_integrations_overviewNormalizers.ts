// utils/superadmin_integrations_overviewNormalizers.ts
// RESPONSIBILITY: Pure response normalization helpers for integration gateways, logs, and entitlements.
import type {
  IntegrationGatewayItem,
  IntegrationLogItem,
  PlanEntitlementItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

const VALID_PROVIDER_KEYS = ['RAZORPAY', 'STRIPE', 'META_WHATSAPP', 'TWILIO_SMS', 'SENDGRID'] as const;

export function resolveBackendProviderKey(idOrKey: string): (typeof VALID_PROVIDER_KEYS)[number] {
  const upper = idOrKey.toUpperCase().replace(/[^A-Z_]/g, '_');
  if (upper.includes('RAZORPAY')) return 'RAZORPAY';
  if (upper.includes('STRIPE')) return 'STRIPE';
  if (upper.includes('WHATSAPP')) return 'META_WHATSAPP';
  if (upper.includes('TWILIO') || upper.includes('SMS')) return 'TWILIO_SMS';
  if (upper.includes('SENDGRID') || upper.includes('SMTP') || upper.includes('EMAIL')) return 'SENDGRID';
  return 'RAZORPAY';
}

export function resolveBackendPlanCode(planId: string): 'STARTER' | 'PRO' | 'ENTERPRISE' {
  const upper = planId.toUpperCase();
  if (upper.includes('ENTERPRISE')) return 'ENTERPRISE';
  if (upper.includes('PRO') || upper.includes('GROWTH')) return 'PRO';
  return 'STARTER';
}

export function normalizeGatewayItem(raw: Record<string, unknown>): IntegrationGatewayItem {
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

export function normalizeLogItem(raw: Record<string, unknown>): IntegrationLogItem {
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

export function groupBackendEntitlements(items: unknown[]): PlanEntitlementItem[] {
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
