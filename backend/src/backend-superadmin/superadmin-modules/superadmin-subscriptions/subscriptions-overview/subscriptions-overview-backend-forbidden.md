# Superadmin subscriptions-overview Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (subscriptions-active-subscribers) from subscriptions-overview.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: subscriptions-overview can no longer be compiled/repaired in isolation and a change in a sibling silently alters subscriptions-overview behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `superadmin-subscriptions/common/`, `superadmin-subscriptions/shared/` or loose business files at the superadmin-subscriptions root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call SuperadminSubscriptionsOverviewPlanReferenceRepository (tables superadmin_saas_subscriptions) from controllers such as SuperadminSubscriptionsOverviewCommandController; only services of subscriptions-overview may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside subscriptions-overview's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (SuperadminJwtAuthGuard, SuperadminRolesGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83

6. **Never remove or rename the permission checks `superadmin.subscriptions.overview.view`, `superadmin.subscriptions.overview.detail`, `superadmin.subscriptions.overview.create`, `superadmin.subscriptions.overview.update`, `superadmin.subscriptions.overview.action`, `superadmin.subscriptions.overview.history` in SuperadminSubscriptionsOverviewSubscriptionActionService, SuperadminSubscriptionsOverviewSubscriptionCreateService, SuperadminSubscriptionsOverviewSubscriptionHistoryService.**
   Consequence: Endpoints would become reachable by any authenticated superadmin-scope token regardless of the granular permission.
   Rule: 83

7. **Never drop the Idempotency-Key handling on POST /api/v1/superadmin/subscriptions/overview, PATCH /api/v1/superadmin/subscriptions/overview/:subscriptionId, POST /api/v1/superadmin/subscriptions/overview/actions.**
   Consequence: Client/network retries will create duplicate invoices/records/side effects.
   Rule: 103

8. **Never emit event names as inline strings; use the constants (`SUBSCRIPTIONS.SUBSCRIPTION.CREATED`, `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED`, `SUBSCRIPTIONS.SUBSCRIPTION.ACTION_APPLIED`, `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED` (+2 more)) and keep the `DOMAIN.ENTITY.ACTION` format.**
   Consequence: Consumers and the host event-registry aggregation will miss or mis-route the event.
   Rule: 50, 0A.2 item 7

9. **Never return ORM entities (`SuperadminSubscriptionsOverviewSubscriptionEntity`) from services or controllers; map to domain/response objects first.**
   Consequence: A column rename or lazy relation leaks into API responses and breaks the frozen contract.
   Rule: 89

10. **Never add inline `CREATE TABLE IF NOT EXISTS` to repositories; schema changes belong in `subscriptions-overview-migrations/` (3 existing).**
   Consequence: Schema drift between environments and unreviewable DDL running at runtime.
   Rule: 24
