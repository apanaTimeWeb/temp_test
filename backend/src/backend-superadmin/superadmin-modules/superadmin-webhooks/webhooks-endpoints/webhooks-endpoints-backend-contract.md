# webhooks-endpoints contract draft

Frontend route: `app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api.ts; app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_webhooks_keys.api.ts

Relevant client functions: fetchWebhookEndpoints, createWebhookEndpoint, deleteWebhookEndpoint, testWebhookPing.

Endpoint registration, listing, deletion and ping only; delivery retries moved to own proposed domain.

Rule 67: NOT_VERIFIED. No authoritative API, persistence, or event contract asserted. No runtime registration.
