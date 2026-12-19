// config/superadmin_integrations_overview.url_config.ts
// Owned by: superadmin/superadmin_integrations/integrations_overview autonomous sub-module
// API endpoint exports MUST NOT be imported outside this feature module.
// Route exports may be imported only by the owning role-level navigation layer.

export const SUPERADMIN_INTEGRATIONS_OVERVIEW_ROUTES = {
  root: '/superadmin/superadmin_integrations/integrations_overview' as const,
  tab: (tabName: string) =>
    `/superadmin/superadmin_integrations/integrations_overview?tab=${encodeURIComponent(tabName)}` as const,
} as const;

export const SUPERADMIN_INTEGRATIONS_OVERVIEW_API = {
  summary: '/api/v1/superadmin/integrations/summary' as const,
  gatewaysList: '/api/v1/superadmin/integrations/gateways' as const,
  gatewayDetail: (id: string) => `/api/v1/superadmin/integrations/gateways/${encodeURIComponent(id)}` as const,
  gatewayUpdate: (id: string) => `/api/v1/superadmin/integrations/gateways/${encodeURIComponent(id)}` as const,
  gatewayTestPing: (id: string) => `/api/v1/superadmin/integrations/gateways/${encodeURIComponent(id)}/test` as const,
  gatewayToggle: (id: string) => `/api/v1/superadmin/integrations/gateways/${encodeURIComponent(id)}/toggle` as const,
  webhooksList: '/api/v1/superadmin/integrations/webhooks' as const,
  webhookCreate: '/api/v1/superadmin/integrations/webhooks' as const,
  webhookUpdate: (id: string) => `/api/v1/superadmin/integrations/webhooks/${encodeURIComponent(id)}` as const,
  webhookDelete: (id: string) => `/api/v1/superadmin/integrations/webhooks/${encodeURIComponent(id)}` as const,
  webhookTestPing: (id: string) => `/api/v1/superadmin/integrations/webhooks/${encodeURIComponent(id)}/ping` as const,
  webhookRetriesList: '/api/v1/superadmin/integrations/webhooks/retries' as const,
  webhookRetryTrigger: (deliveryId: string) =>
    `/api/v1/superadmin/integrations/webhooks/retries/${encodeURIComponent(deliveryId)}/retry` as const,
  apiKeysList: '/api/v1/superadmin/integrations/api-keys' as const,
  apiKeyCreate: '/api/v1/superadmin/integrations/api-keys' as const,
  apiKeyRotate: (keyId: string) => `/api/v1/superadmin/integrations/api-keys/${encodeURIComponent(keyId)}/rotate` as const,
  apiKeyRevoke: (keyId: string) => `/api/v1/superadmin/integrations/api-keys/${encodeURIComponent(keyId)}` as const,
  rateLimitsGet: '/api/v1/superadmin/integrations/rate-limits' as const,
  rateLimitsUpdate: '/api/v1/superadmin/integrations/rate-limits' as const,
  logsList: '/api/v1/superadmin/integrations/logs' as const,
  logDetail: (logId: string) => `/api/v1/superadmin/integrations/logs/${encodeURIComponent(logId)}` as const,
  entitlementsList: '/api/v1/superadmin/integrations/entitlements' as const,
  entitlementUpdate: '/api/v1/superadmin/integrations/entitlements' as const,
  libraries: '/api/v1/superadmin/integrations/libraries' as const,
  apiGuardProbe: '/api/v1/superadmin/integrations/api-guard-probe' as const,
} as const;
