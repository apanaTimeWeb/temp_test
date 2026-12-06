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


## Phase 13 — persisted invoice quote basis and post-lock authorization repair

Source commit `754b3230c0c3356fa92dd4ecf975b19787bcc4f3`. Billing owner now locks the exact draft invoice by library, invoice and revision and verifies complete line arithmetic, currency, subscription linkage and zero prior discount. Promotions owner uses only the structural read port, checks resource-specific authorization before and after invoice/promotion locks, and returns a non-binding pre-tax quote. No tax, eligibility, financial posting, redemption consumption or public route is activated. Invoice-first/promotion-second lock order must be coordinated with future financial writers. Shared idempotency repository reauthorizes after reservation/row-lock waits and before completion, denying stale replay and rolling back all same-transaction effects on denial. No direct sibling source imports. 72/72 isolated tests (63 regression and nine new), strict modified closure compilation with temporary TypeORM shape; eight source/test blob hashes match. No dependency, frontend, entity or migration changes. Actual host authorization composition, full dependency build, live PG/Redis/Nest/JWT and canonical frontend contracts remain unverified; DNS resolution failed. Draft-only invoice constraints and conditional redemption write block remain intact. Earlier Phase12 gates remain open. See `backend/database-architecture/entity-phase1/phase13/plans-invoice-basis-retry-security-verification.json`. Formal closure NOT_VERIFIED; no cumulative ZIP because full checkout unavailable.
