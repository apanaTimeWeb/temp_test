# webhook-deliveries-retries contract draft

Frontend route: `app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx`

Evidence: api/superadmin_integrations_webhooks_keys.api.ts:75,83

API adapter source inventory: app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_overview.api.ts; app/frontend_superadmin/superadmin_integrations/integrations_overview/api/superadmin_integrations_webhooks_keys.api.ts

Relevant client functions: fetchWebhookRetries, triggerWebhookRetry.

Delivery/retry lifecycle distinct from endpoint registration/deletion/ping.

Rule 67: NOT_VERIFIED. No authoritative API, persistence, or event contract asserted. No runtime registration.
