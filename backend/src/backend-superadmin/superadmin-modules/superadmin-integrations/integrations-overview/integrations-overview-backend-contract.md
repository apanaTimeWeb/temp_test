# integrations-overview-backend-contract.md

Status: NOT_VERIFIED / Rule 67 freeze pending.

- Frontend route: `app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx`
  - API source: app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api.ts; app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_webhooks_keys.api.ts
  - Client functions: fetchIntegrationSummary, fetchIntegrationGateways, updateIntegrationGateway, testIntegrationGatewayPing, toggleIntegrationGateway, fetchIntegrationLogs, fetchPlanEntitlements, updatePlanEntitlement, fetchWebhookEndpoints, createWebhookEndpoint, deleteWebhookEndpoint, testWebhookPing, fetchWebhookRetries, triggerWebhookRetry, fetchApiKeys, createApiKey, rotateApiKey, revokeApiKey, fetchRateLimits, updateRateLimits
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

No authoritative server API, permission, persistence or event contract is asserted. Shared host infrastructure remains host-owned.
