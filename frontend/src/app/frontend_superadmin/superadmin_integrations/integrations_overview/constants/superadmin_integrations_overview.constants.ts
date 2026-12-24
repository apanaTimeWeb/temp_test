// constants/superadmin_integrations_overview.constants.ts
// Single source of truth for static configurations, status codes, and enum registries.

export const INTEGRATION_CATEGORIES = [
  { id: 'all', label: 'All Providers', countKey: 'total' },
  { id: 'payment', label: 'Payment Gateways', countKey: 'payment' },
  { id: 'messaging', label: 'SMS & WhatsApp', countKey: 'messaging' },
  { id: 'email', label: 'Email & SMTP', countKey: 'email' },
  { id: 'storage', label: 'Cloud File Storage', countKey: 'storage' },
  { id: 'hardware', label: 'Barcode & QR', countKey: 'hardware' },
  { id: 'biometric', label: 'Attendance & Biometric', countKey: 'biometric' },
] as const;

export type IntegrationCategoryId = (typeof INTEGRATION_CATEGORIES)[number]['id'];

export const INTEGRATION_STATUSES = {
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  TEST_MODE: 'test_mode',
  DEGRADED: 'degraded',
} as const;

export type IntegrationStatus = (typeof INTEGRATION_STATUSES)[keyof typeof INTEGRATION_STATUSES];

export const INTEGRATION_ENVIRONMENTS = {
  PRODUCTION: 'Production',
  SANDBOX: 'Sandbox',
} as const;

export type IntegrationEnvironment = (typeof INTEGRATION_ENVIRONMENTS)[keyof typeof INTEGRATION_ENVIRONMENTS];

export const WEBHOOK_EVENT_CATALOG = [
  'tenant.created',
  'tenant.suspended',
  'branch.created',
  'subscription.renewed',
  'subscription.expired',
  'payment.success',
  'payment.failed',
  'attendance.checkin',
  'attendance.biometric_sync',
  'invoice.generated',
  'invoice.overdue',
  'member.admitted',
  'member.expired',
] as const;

export type WebhookEventName = (typeof WEBHOOK_EVENT_CATALOG)[number];

export const API_KEY_STATUSES = {
  ACTIVE: 'active',
  REVOKED: 'revoked',
  EXPIRING_SOON: 'expiring_soon',
} as const;

export type ApiKeyStatus = (typeof API_KEY_STATUSES)[keyof typeof API_KEY_STATUSES];

export const INTEGRATION_TABS = [
  { id: 'gateways', label: 'Connected Providers', icon: 'Layers' },
  { id: 'webhooks', label: 'Webhooks & Retries', icon: 'Webhook' },
  { id: 'api-keys', label: 'API Keys & Rate Limits', icon: 'Key' },
  { id: 'logs', label: 'Integration Logs', icon: 'Activity' },
  { id: 'entitlements', label: 'Plan Entitlements', icon: 'ShieldCheck' },
] as const;

export type IntegrationTabId = 'gateways' | 'webhooks' | 'api-keys' | 'logs' | 'entitlements';

/** Target paths evaluated by the API Guard Policy Probe (not FE client endpoints — those live strictly in url_config.ts). */
export const API_GUARD_PROBE_TARGETS = [
  { path: '/api/v1/integrations/gateways/ping', name: 'Gateway Health Probe', method: 'GET' },
  { path: '/api/v1/integrations/webhooks/dispatch', name: 'Webhook Event Dispatch', method: 'POST' },
  { path: '/api/v1/integrations/api-keys/validate', name: 'API Key & Token Validator', method: 'POST' },
  { path: '/api/v1/integrations/rate-limits/check', name: 'Rate Limiter Token Bucket', method: 'GET' },
  { path: '/api/v1/tenants/modules/guard', name: 'Zero-Trust Module Guard', method: 'POST' },
  { path: '/api/v1/finance/payments/collect', name: 'Payment Gateway Execution', method: 'POST' },
] as const;
