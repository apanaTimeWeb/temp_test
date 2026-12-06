# superadmin-plans-promotions-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_plans/plans_promotions/page.tsx`
  - API source: app/frontend_superadmin/superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api.ts
  - Client functions: fetchSuperadminPlansPromotions, createSuperadminPlanPromotion, updateSuperadminPlanPromotion
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.


## Approved metadata candidate dependency map
- Owns registered MASTER_DB superadmin_saas_promotions. Conditional superadmin_plans_promotion_redemptions candidate remains unregistered and write-blocked. Reference evidence checks authoritative table when available, never converts missing schema into zero usage.
- Shared infrastructure: platform permission evidence/verified identity, durable idempotency, Redis lease, audit append, event log/outbox. Requires real host configuration. No sibling-owned billing/redemption workflow is activated.
- Producer contracts in existing central registry: PLANS.PROMOTION.CREATED / UPDATED v1, {aggregateId, revision, requestId}, global scope, transactional pending outbox; no verified consumers or publisher. No undeclared subscriptions. Dependency/consumer activation and registry/graph reconciliation remain host verification tasks.
- Forbidden: unapproved consumption, discount application, reversal, payment mutation, fabricated usage, tenant DB writes or frontend change.


## Advisory quote evidence

Owner-local quote service reads the registered promotion under revision lock and conditional redemption count using READ COMMITTED MASTER_DB. No direct sibling access or redemption write. Authoritative eligible subtotal and currency must be supplied by future billing owner; advisory output is not a durable financial decision. Missing table fails closed. Conditional schema remains unregistered. See backend/database-architecture/entity-phase1/phase13/plans-host-lifecycle-quote-verification.json.
