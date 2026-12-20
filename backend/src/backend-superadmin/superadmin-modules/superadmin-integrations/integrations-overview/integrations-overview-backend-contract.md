# Superadmin integrations-overview Frozen API & Event Contract

Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (all 14 controllers), `SuperadminIdempotencyInterceptor` (all 5 command controllers)

## Co-Located Modules (8 `@Module`s — Rule 0I Split Tracked)
1. `IntegrationsOverviewModule`: `GET /overview`, `GET /overview/summary`, `GET /overview/libraries`, `POST /overview/probe`
2. `IntegrationsProvidersModule`: provider list/get/upsert (`INTEGRATION.PROVIDER.UPDATED`)
3. `IntegrationsLogsModule`: paginated integration log queries (`superadmin_integrations_logs_records`)
4. `ApiAccessKeysModule`: API key list/create/revoke (`API_ACCESS.KEY.SAVED`, `API_ACCESS.KEY.REVOKED`)
5. `ApiRateLimitsPolicyModule`: plan rate-limit policy list/upsert (`API_RATE_LIMIT.POLICY.UPDATED`)
6. `IntegrationEntitlementsPlanAccessModule`: plan-provider entitlement matrix (`INTEGRATION.ENTITLEMENT.UPDATED`)
7. `WebhooksEndpointsModule`: webhook endpoint CRUD (`WEBHOOK.ENDPOINT.SAVED`, `WEBHOOK.ENDPOINT.DELETED`)
8. `WebhookDeliveriesRetriesModule`: delivery history & retry enqueue (`WEBHOOK.DELIVERY.RETRY_QUEUED`)

## Emitted Domain Events (Canonical Rule 50, transactional `public.outbox_events`)
- `WEBHOOK.ENDPOINT.SAVED`, `WEBHOOK.ENDPOINT.DELETED`
- `API_ACCESS.KEY.SAVED`, `API_ACCESS.KEY.REVOKED`
- `INTEGRATION.ENTITLEMENT.UPDATED`
- `API_RATE_LIMIT.POLICY.UPDATED`
- `INTEGRATION.PROVIDER.UPDATED`
- `WEBHOOK.DELIVERY.RETRY_QUEUED`
*(Pending registration in host `src/core/event-registry.constants.ts`.)*

## Consumed Events
None declared.
