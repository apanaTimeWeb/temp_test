# superadmin-integrations-overview-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx`
  - API source: app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api.ts; app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_webhooks_keys.api.ts
  - Client functions: fetchIntegrationSummary, fetchIntegrationGateways, updateIntegrationGateway, testIntegrationGatewayPing, toggleIntegrationGateway, fetchIntegrationLogs, fetchPlanEntitlements, updatePlanEntitlement, fetchWebhookEndpoints, createWebhookEndpoint, deleteWebhookEndpoint, testWebhookPing, fetchWebhookRetries, triggerWebhookRetry, fetchApiKeys, createApiKey, rotateApiKey, revokeApiKey, fetchRateLimits, updateRateLimits
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.
