# Consolidated Phase 12 / Phase 13 activation gate
Status: PROPOSED_FOR_GREENFIELD_APPROVAL; not a frozen API or verified host binding.

Do not repeat internal snapshot, draft, read/write repository, locking or command orchestration work. Both Plans leaves now have conditional command source and isolated tests. The original frontend remains unchanged.

## Rule 67 — transport
The canonical pricing catalog and promotion *_features.md files explicitly describe preview-only mutations and BLOCKED_BY_SUPPLIED_SCOPE. Their newer API adapters advertise GET/POST/PUT at /api/v1/superadmin/plans/catalog and /api/v1/superadmin/plans/promotions, and explicitly require approved endpoint, request-schema, response-schema and authorization-contract. The adapter payloads omit rich fields and conflict with persistence types. These paths are candidate endpoints, not a mutual freeze.

Recommended consolidated amendment (approval and frontend contract artifacts required):
- Use full owner-local field schemas; monetary minor units and storage bigint as decimal strings, nullable values preserved, percentage as fixed-scale decimal string, UTC RFC3339 timestamp for expiry. Define UI mapping from display date/time with an explicitly selected business timezone.
- Use bounded cursor list response; detail and mutation responses are typed, canonical ApiResponse envelopes. Use UUIDv4 idempotency keys and quoted exact int32 If-Match revisions for replacement. Freeze conflict/error and replay response semantics; the current core retry implementation returns receipt identity/revision only and is not the complete public replay response contract.
- Explicitly define entitlement/usage/MRR/tenant display projections and owners. Do not fabricate these from plan metadata or promotion fixture usage. No silent field loss or invented default. Update frontend type/schema/adapter/contract tests in approved working copy or via documented corrections.

## Plan lifecycle — proposed
New plans may be created only after verified platform authorization and authoritative currency validation. Existing subscriptions retain their persisted recurring amount/currency until an explicit subscription-owner transition. Do not automatically migrate prices, invoices or entitlements on catalog edit. Require an authoritative dependency check and transaction policy for deactivation, quotas, trial and feature changes. Freeze the billing/renewal/proration, retirement and historical entitlement semantics with the subscription owner. No destructive delete. Existing FK is evidence of reference, not proof of lifecycle policy.

## Promotion lifecycle — proposed
Use disjoint FIXED and PERCENT metadata; percentage is exact scale 4. Keep expiry instant nullable; recommend null max uses = unlimited, zero = no new redemptions, positive = cap, subject to approval. Do not apply discounts or activate conditional redemption persistence until atomic eligibility, currency, rounding, consumption/reversal/idempotency and usage-count semantics are agreed with billing/subscription owners. Never infer zero usages from missing data.

## Host/security — unresolved evidence
Require actual JWT actor and verified platform RBAC with resource-bound permissions; freeze trusted platform scope key and operation namespace. Existing CoreIdempotencyTransactionRepository is a candidate compatible retry boundary, not verified production binding. Confirm matching request replay including canonical response and X-Cache behavior. Implement real transaction-bound lifecycle authorization and owner-local audit/outbox handoff using verified shared contracts; validate event names/schema, audit outcome and scope. A policy/effects boolean interface is not evidence of real authorization or persistence. Bind Nest providers/controllers only after the approved dependency/host and mutual API contracts exist. No fake allow-all adapters or new dependencies.

## Earlier Phase 12 gates (not waived)
- Notice audience: confirm shared owner, linkage, applicability and recipient role mapping.
- Notification recipient: confirm fanout identity, per-recipient read/delivery, consent and authorization.
- Diagnostics: confirm observability owner, redaction, retention and scoped read contract.
- Support grant: confirm privileged approval, ticket/library binding, scope, expiry, revocation and audit.
- Branches: confirm full API, lifecycle, quota and manager identity plus tenant-local audit/outbox/idempotency and cross-DB recovery.
- Settings and promotion conditional migrations: confirm owner and activation contracts.

## Verification and completion
Run npm run verify:phase13-source and npm run build:persistence on dependency-installed checkout; execute existing disposable PostgreSQL Plans/Promotions suites with approved DB prerequisites; verify JWT/RBAC, canonical API contract/E2E/Selenium, outbox, idempotency and lifecycle integration. Full module gate remains PARTIALLY_DELIVERED_BLOCKED. No next-phase closure until unresolved authoritative contracts and all applicable source gates are addressed. Full repository checkout unavailable in current container due to DNS; source-only patch is not cumulative archive.


## Command composition verification and remaining foundation defects

Both conditional command services now fail before policy/effects if the transaction ends during lock/write, and verify the locked revision. 62 unit tests plus 6 composed tests passed using real core retry, service and owner repository code with SQL doubles; 18 local blobs matched GitHub. Disposable PostgreSQL command retry/rollback harnesses extended but not executed. Rule 30: registered audit schema lacks actor_role, old_value, new_value, ip_address; Rule 50: expected central event registry path returned 404. Shared-owner compatibility and schema/registry repair design are required, with no invented historical data or event types. backend/database-architecture/entity-phase1/phase13/plans-command-composition-verification.json. No production adapter binding or phase closure. Stop repeating completed internal layers; resolve the outstanding approved contract gates as one batch.


## Consolidated shared-foundation repair — audit and event registry

Registered an additive Rule 30 migration (four nullable fields: actor_role, old_value, new_value, ip_address), preserving legacy rows and prior applied migration source. Existing operation/resource_type/resource_id/occurred_at correspond to action/entity_type/entity_id/timestamp. New shared audit append repository accepts only reviewed scalar projections, requires an active MASTER_DB write transaction, validates receipts, and does not bind production authorization or policy. Legacy writers still need trusted actor/role/IP context and reviewed projections. New Rule 50 registry is at src/core/event-registry.constants.ts and intentionally has no approved event names. It fails closed; no actual event/outbox publication is authorized. 12 new audit/registry unit tests + 62 Plans unit regression tests + 6 composed regression tests passed; live DB, full build, static schema suite and actual host bindings not run. Historical evidence and counts retained; current registered migrations are 17 (15 MASTER_DB, 2 TENANT_DB) out of 48 sources. Conditional entity count 44 reconciles to 43 business domain entities and the shared core feature_definitions entity. No frontend writes. See backend/database-architecture/entity-phase1/phase13/foundation-audit-event-repair-verification.json. Phase 12/13 closure remains blocked by real contract/host gates.


## Platform authorization source and consolidated completion gate

The shared core authorization repository and internal command policy are implemented and included in the persistence build manifest. Actual SQL joins existing registered users, sessions and RBAC tables with explicit platform scope, active session, soft-deletion, expiry, revocation and exact permission predicates. Mutation policy can lock the persisted evidence in its caller-owned transaction. Trusted JWT verification and approved permission registry/config remain mandatory unbound prerequisites. No user-supplied role claim or permission fallback is accepted. 10 new unit tests plus 80 regression tests passed in isolated/test-double environments; PostgreSQL harness syntax passed; full build and live DB not run. backend/database-architecture/entity-phase1/phase13/platform-authorization-repair-verification.json.

**Completion gate remains BLOCKED, not SOURCE_COMPLETE_RUNTIME_PENDING:** unresolved transport/business/security decisions are source gates, not mere runtime unavailability. The previously proposed activation decision package must be explicitly reconciled with the owner-approved frontend contract (rich fields vs narrow adapters; money string vs number; nullable and derived fields), subscription/promotion lifecycle rules, four Phase 12 owner decisions, verified JWT/Redis/Nest host and dependency versions, real platform role/permission identifiers and idempotency scope, complete audit/outbox event/replay contracts. No new domain or repeated conditional primitive development should substitute for these decisions. Original frontend preserved; no new dependency or migration.


## Rule 103 successful-response persistence repair

The existing shared idempotency repository now shares one transaction path for legacy identity/revision receipts and approved complete successful response replay. New response domain validates Rule 28 success wire shape, captures bounded immutable JSON with an endpoint-owner approval policy, and preserves exact status/body/requestId in existing response_status and response_payload columns. Legacy rows are not converted. A replay marker is returned for a future HTTP adapter; no public X-Cache header or controller binding exists yet. New path rejects mismatched fingerprint with IDEMPOTENCY.KEY.PAYLOAD_MISMATCH. 10 new response tests, 10 legacy retry tests, 62 Plans unit, 6 Plans composed and 22 audit/RBAC regression tests passed (110 total). Strict check limited to response domain/database policy; repository emitted with noCheck due to unavailable TypeORM declarations. PostgreSQL harness syntax checked but not executed. backend/database-architecture/entity-phase1/phase13/durable-response-replay-verification.json. Redis locking, approved response policies, failure replay semantics, real host bindings and previous Rule 67/77/security/ownership gates remain unresolved. No migration, dependency, frontend or unrelated domain change.
