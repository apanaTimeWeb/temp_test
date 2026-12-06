# superadmin-plans-pricing-catalog-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/page.tsx`
  - API source: app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.api.ts
  - Client functions: fetchSuperadminPlansCatalog, createSuperadminPlanCatalog, updateSuperadminPlanCatalog
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.


## Approved metadata candidate dependency map
- Owns registered MASTER_DB superadmin_saas_plans, existing canonical entity and migration; no new table or tenant DDL.
- Read-only lifecycle evidence from Subscriptions Overview owner through injected PlanDependencyEvidence.hasAnyReference. No direct business sibling import in production owner source. Caller holds plan FOR UPDATE; subscription writer must enforce active plan, currency and price snapshot under coordinated lock discipline. Any existing reference (including historical) conservatively blocks protected changes.
- Shared infrastructure: platform permission evidence and verified identity port, durable idempotency, Redis lease, audit append, event log/outbox. Actual host configuration required; no fake RBAC.
- Producer contracts in existing central registry: PLANS.PRICING_PLAN.CREATED / UPDATED v1, {aggregateId, revision, requestId}, global scope, transactional pending outbox; no verified consumers or publisher. No undeclared event subscription. Dependency/consumer activation and registry/graph reconciliation remain host verification tasks.
- Forbidden: tenant DB writes, subscription price mutation or sibling-owned billing logic; unapproved financial transition and frontend changes.
