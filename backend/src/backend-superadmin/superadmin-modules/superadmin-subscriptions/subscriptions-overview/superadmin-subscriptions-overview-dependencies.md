# superadmin-subscriptions-overview-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/page.tsx`
  - API source: app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api.ts
  - Client functions: fetchSuperadminSubscriptionsOverview, createSuperadminSubscriptionOverview, updateSuperadminSubscriptionOverview
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.


## Approved Plans dependency support only (no new active business domain)
Subscription Overview owns the read-only hasAnyReference query against registered MASTER_DB superadmin_saas_subscriptions.plan_id. Pricing Catalog uses the injected contract while retaining its plan FOR UPDATE lock. Any reference, including historical, is considered evidence. This does not implement or authorize subscription mutation, renewal or proration. Future subscription writer must check active plan and capture its recurring amount/currency snapshot under coordinated locks. No cross-owner ORM, migration or business mutation added; no event consumer activated.


## Subscription owner draft/read runtime — source checkpoint

Source `3420c72f5aaa404307d32bb68873b79ba3278eac`. Registered MASTER_DB subscription schema and plan owner dependencies inspected. Five owner-local production files implement internal list/detail, immutable domain validation, explicit transaction checks, DRAFT create and revision-CAS replacement, and request-scoped runtime factory. Read scope is library UUID, fixed parameterized SQL, REPEATABLE READ count/page, joined plan/library names; no arbitrary tenant data query. Mutations lock the active plan revision and selected cycle price before library and draft, preserve exact bigint minor units, reject stale revision/non-DRAFT/previously configured lifecycle fields, and never accept client price or activate/renew/cancel a subscription. Existing schema permits multiple drafts. Four distinct provisioned **platform-wide** permissions required; no per-library delegated authorization asserted. Shared Redis lease, authorized durable receipt, safe audit and library-scoped immutable events/outbox append in one transaction. Registered new v1 subscription draft events require matching library UUID in immutable log and both payloads; dispatch retains scope. Existing Plans/Notices global v1 payloads unchanged. No public route or canonical response freeze, no host registration, permission seeds, payment, promotion consumption, renewal, lifecycle, invoice or entitlement side effect. 121/121 isolated tests (110 prior +11 new), 11 tested source/test blobs match, strict changed closure compile using temporary TypeORM shape. No live PostgreSQL/Redis/JWT or whole framework build, full checkout or cumulative archive. This direct Plans/Billing dependency does not close prior Notice or Phase12/13 gates. Evidence: `backend/database-architecture/entity-phase1/phase13/subscriptions-draft-runtime-verification.json`.
