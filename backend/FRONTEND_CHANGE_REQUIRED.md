# Frontend Change Required — active library directory

Frontend original preserved. Source locations relative to app/frontend_superadmin/superadmin_libraries/libraries_overview/.

## Change FCR-001 — Truthful directory data and state

ID: FCR-001
Frontend file: hooks/useSuperadminLibrariesOverview.ts
Exact location: 14–94 useSuperadminLibrariesOverview
Current frontend behavior: Fixtures overlay six-field API; empty result does not clear; error:null.
Required backend-compliant behavior: Consume authoritative list and derived fields; truthful empty/loading/error; never fallback to fake values.
Architecture/security rule: 67,82A,118
Required frontend change: Replace fixture overlays; update frontend types, schemas and MSW after mutually approved complete projection.
API contract impact: GET /api/v1/superadmin/libraries/directory; six existing fields preserved; additional fields require mutual freeze.
UI/UX impact: Correct empty/error and missing values.
Migration/compatibility: No destructive migration; new DTO additive after alignment.
Blocking severity: P1
Can backend proceed without this change: NO — full directory parity blocked; core persistence source may proceed.

## Change FCR-002 — Server-side provisioning

ID: FCR-002
Frontend file: components/SuperadminLibrariesCreateAccountModal.tsx; utils/SuperadminLibrariesCreateAccountUtils.ts; components/SuperadminLibrariesOverviewPageClient.tsx
Exact location: modal 81–100; utils 65–117; PageClient 93–102
Current frontend behavior: Synthetic ID/invitation token and local timer; POST sends only four fields.
Required backend-compliant behavior: Server-issued identity, authorized resumable provisioning and single-use invitation; only actual verified readiness.
Architecture/security rule: 0G,39,67,103
Required frontend change: Replace preview submission/results with approved server contract; show draft/pending/failed/verified states; no raw secret logging.
API contract impact: Existing POST minimal fields do not authorize provisioning; full workflow endpoint/method/schema must be mutually approved, not invented here.
UI/UX impact: Real progress and invitation result.
Migration/compatibility: Draft may omit timezone; activation requires validated timezone; no migration of fixture IDs.
Blocking severity: P0
Can backend proceed without this change: NO — provisioning feature blocked until alignment; safe core schema source independent.

## Change FCR-003 — Separate lifecycle semantics

ID: FCR-003
Frontend file: hooks/useSuperadminLibrariesOverview.ts; types/SuperadminLibrariesCreateAccountTypes.ts
Exact location: hook 42; wizard 4–20, 66–75
Current frontend behavior: All non-Maintenance statuses rendered Active; business and provisioning status mixed.
Required backend-compliant behavior: Explicit approved lifecycle mapping; preserve trial/suspended/draft and actual DB readiness.
Architecture/security rule: 39,67,82A
Required frontend change: Update types/filter/status rendering and mapping after contract freeze; do not map suspended to Active.
API contract impact: GET/POST/PUT directory status; explicit semantic mapping required.
UI/UX impact: Accurate status badges and filters.
Migration/compatibility: Approved enum mapping; existing data migration review if any.
Blocking severity: P1
Can backend proceed without this change: NO — status mutation parity blocked.

## Change FCR-004 — Authorize tenant impersonation

ID: FCR-004
Frontend file: components/SuperadminLibrariesImpersonateModal.tsx
Exact location: 20–39
Current frontend behavior: Browser sessionStorage + window.open selects target.
Required backend-compliant behavior: Server-signed short-lived context after RBAC, reason/ticket validation and audit; no client-selected DataSource.
Architecture/security rule: 0G,39,67,83
Required frontend change: Remove local trust boundary; request approved server grant and use authorized session.
API contract impact: No verified impersonation API exists; future contract must be approved.
UI/UX impact: Access denied/expired handling and audit.
Migration/compatibility: Do not migrate sessionStorage or synthetic grant as authority.
Blocking severity: P0
Can backend proceed without this change: NO — sensitive access feature blocked.

## Change FCR-005 — Real branch and feature mutations

ID: FCR-005
Frontend file: components/SuperadminLibrariesOverviewPageClient.tsx; components/SuperadminLibrariesBranchManagerModal.tsx; components/SuperadminLibrariesManagerModulesModal.tsx
Exact location: PageClient 68–91; branch modal 24–51; manager modules 22–81
Current frontend behavior: Local state changes, generated branches, admin/manager switches.
Required backend-compliant behavior: Tenant branch owner and feature/RBAC authorization; logical references only across DBs.
Architecture/security rule: 0G,39A,39B,67,83
Required frontend change: Replace local persistence with frozen authorized calls; distinguish feature visibility from permission grant.
API contract impact: No verified branch/feature mutation contract for these directory controls; reconcile owning modules.
UI/UX impact: Actual saved/error state.
Migration/compatibility: No duplicate master branches; existing tenant owner data preserved.
Blocking severity: P0
Can backend proceed without this change: NO — mutation parity blocked; owner schema independent.

## Change FCR-006 — Authenticated My Profile

ID: FCR-006
Frontend file: app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationPageClient.tsx
Exact location: 65–78,93–95,297–315
Current frontend behavior: First row, personal profile, fake success after failures
Required backend-compliant behavior: Resolve authenticated identity, not arbitrary library; real error and revision
Architecture/security rule: 0G,39A,67,83
Required frontend change: Bind subject, correct profile/phone/timezone contract and success state
API contract impact: GET /api/v1/superadmin/libraries/profile; PUT /profile/{id}; mutual alignment required
UI/UX impact: Correct identity and truthful success
Migration/compatibility: No library_profiles table; core users separate from libraries
Blocking severity: P0
Can backend proceed without this change: NO — live feature parity blocked; independent schema source can proceed.

## Change FCR-007 — Onboarding draft

ID: FCR-007
Frontend file: app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/components/SuperadminLibrariesOnboardingSetupPageClient.tsx
Exact location: 56–95; API 15–27,34–48
Current frontend behavior: First row, no library ID, ignores unsuccessful response, save called launch
Required backend-compliant behavior: Authorize actor and optional target; select draft; distinguish save/launch
Architecture/security rule: 39A,67,103,109
Required frontend change: Explicit target/draft selection; check success; align INR minor mapping; no new launch assumed
API contract impact: GET/POST onboarding-setup; target contract requires alignment
UI/UX impact: Actual draft success/failure
Migration/compatibility: No operational seat/shift/fee rows
Blocking severity: P1
Can backend proceed without this change: NO — live feature parity blocked; independent schema source can proceed.

## Change FCR-008 — Branch tenant/metadata

ID: FCR-008
Frontend file: app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api.ts
Exact location: 6–30,73–137,169–192
Current frontend behavior: Hardcoded tenant ID/contact/capacity fallback and generic metadata
Required backend-compliant behavior: Verified server target and typed allowlist, truthful projections
Architecture/security rule: 0G,39A,39B,67,83
Required frontend change: Remove fabricated fallbacks and unknown status coercion; authorized resource selection
API contract impact: GET/POST/PUT branches/directory; target ID not trusted routing context
UI/UX impact: Unavailable values instead of fake data
Migration/compatibility: No master branch table or fixture import
Blocking severity: P0
Can backend proceed without this change: NO — live feature parity blocked; independent schema source can proceed.

## Change FCR-009 — Transfer/closure safety

ID: FCR-009
Frontend file: app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api.ts; app/frontend_superadmin/superadmin_branches/branches_overview/schemas/superadmin_branches_overview.schema.ts
Exact location: API 194–262; schema 24–38
Current frontend behavior: Generic PUT manager name/email/phone; closure trusts client memberDues
Required backend-compliant behavior: Verified user ID/RBAC, atomic assignment close/create; authoritative ledger dues and audit
Architecture/security rule: 0G,39B,41,67,83,119
Required frontend change: Align explicit command and resource selection; no client money authority
API contract impact: Generic PUT insufficient; no endpoint invented
UI/UX impact: True conflicts and permission errors
Migration/compatibility: Retain assignment history; authoritative closure
Blocking severity: P0
Can backend proceed without this change: NO — live feature parity blocked; independent schema source can proceed.

## Change FCR-010 — Reconcile original ZIP and current repository API availability

ID: FCR-010
Frontend file: frontend/src/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/api/superadmin_libraries_onboarding_setup.api.ts; frontend/src/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/api/superadmin_libraries_profile_configuration.api.ts; frontend/src/app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api.ts
Exact location: exported API contract status and fetch/create/update/transfer functions (current repository base 57dff905e28a598a80a52d5f4f5a8f2073421ad5)
Current frontend behavior: profile/onboarding status unavailable, networkCallsEnabled false; branch functions return synthetic successes. Original ZIP adapters declare network calls.
Required backend-compliant behavior: use mutually aligned, authenticated owner APIs and truthful responses; do not assume ZIP declarations are current live contracts.
Architecture/security rule: 0G,39A,39B,67,83,103
Required frontend change: reconcile two source versions, enable calls only after actual host contract and integration tests; preserve field/feature requirements from original ZIP.
API contract impact: original ZIP directory, onboarding and profile API paths are source evidence only; current repository no verified live transport.
UI/UX impact: real error/loading/empty and persisted results instead of synthetic success.
Migration/compatibility: no synthetic IDs or fake data imported; verified existing tenant schema required.
Blocking severity: P0
Can backend proceed without this change: NO — API parity blocked; independent entity/migration source can proceed.

## Change FCR-011 — Plan catalog money and entitlement contract
Frontend file: frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes.ts and api/superadmin_plans_pricing_catalog.api.ts
Current behavior: number price fields, optional annual/half-yearly, storage display string, UI feature options; status-only API with networkCallsEnabled false.
Required behavior: explicit smallest-unit integer + currency for every price (safe decimal-string boundary if beyond JS safe integer); exact cycle and nullable limit semantics; bytes vs display storage, supported currency and enum mapping; use authoritative plan UUID, revision and server-side authorization/idempotency. Distinguish unknown quota from unlimited and plan defaults from actual entitlements.
Rules: 39A,58,67,89,102,103,109. Blocking: live contract unavailable. No frontend edit or fabricated endpoint.

## Change FCR-012 — Promotion format vs actual redemption
Frontend file: frontend/src/app/frontend_superadmin/superadmin_plans/plans_promotions/types/SuperadminPlansPromotionsTypes.ts and api/superadmin_plans_promotions.api.ts
Current behavior: discount display string, optional numeric minor amount/currency, expiry, uses and maxUses, Active/Expired status; network disabled.
Required behavior: discriminated FIXED vs PERCENT input, canonical code, explicit currency, exact decimal percent, expiry instant and authoritative redemption count; distinguish disabled/expired/exhausted; enforce usage limits transactionally once financial authority verified; do not parse arbitrary display labels or synthesize counts.
Rules: 39A,67,89,103,109. Blocking: redemption and host/API authority unresolved. No public endpoint or financial mutation.

## Change FCR-013 — Subscription identity, state and pricing
Frontend file: frontend/src/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes.ts; api/superadmin_subscriptions_overview.api.ts; subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.api.ts
Current behavior: tenant/plan display strings, mixed payment and subscription statuses, mrr/customPrice numeric, optional dates, history/contacts and autoRenewal; both adapters disabled.
Required behavior: stable library/plan UUID and revision, canonical subscription lifecycle separate from invoice/payment state; explicit billing cycle and amount/currency snapshot vs MRR projection, no display-string inference; server-derived audit history and contacts; agreed UTC/renewal calendar/timezone semantics, eligibility/RBAC and transaction/idempotency. One current subscription per library is internal design, must align actual business workflow before enabling mutations. No fabricated successful requests, billing or renewals.
Rules: 39A,58,67,89,103,109. Blocking: current host contracts missing; old ZIP evidence needs reconciliation. Frontend unchanged.

## Change FCR-014 — Billing draft, legal invoice, payment and ledger boundary
Frontend: frontend/src/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes.ts and api/superadmin_billing_invoices.api.ts.
Current behavior: display tenant string, numeric amount/rate/tax fields without currency, mixed payment status, gateway/UTR and webhook flags, credit note and gateway-secret config UI; API status CONTRACT_MISSING and networkCallsEnabled false.
Required behavior: stable library/subscription UUID and revision, explicit minor-unit values with currency, exact decimal quantity and approved rounding/tax policy; draft vs issued and verified payment state separation. Read paidAmount/balanceDue/netAmount from authoritative ledger projections; no client-provided verification or direct balance/status writes. Gateway secrets remain server-side and must never appear in read responses. Legal numbering, due-date/timezone, tax, provider callbacks, payment/credit reversal and ledger scope/permissions must be frozen and tested. Do not fabricate APIs or activate payments. Rule 0G,39A,39B,67,89,103,109,119. Frontend unchanged.

### FCR-014 archive evidence update
Original library-frotnend.zip adapter lines 13,17–34,108–134 and URL config lines 20–25 confirm GET/POST/PUT declarations and If-Match; current adapter disabled. The write DTO accepts invoiceNumber, issuedAt and paymentStatus without authoritative library UUID/ledger contract. Original mapper derives tax from hardcoded 1.18 and supplies display fallbacks (58–60 and following). Keep both sources unchanged. Require explicit canonical library/subscription IDs, draft lifecycle and server-issued identifiers/payment projections; distinguish platform SaaS from member receipts aliases. See backend/database-architecture/entity-phase1/phase6/draft-persistence-verification.json. Status: SOURCE_CONFLICT / CONTRACT_CONFLICT, no live API enablement.

### FCR-014 — Accounting dependency decision
Platform SaaS accounting owner now has internal ledger source (distinct MASTER_DB tables, canonical gym_id from libraries.id). No approved frontend accounting route or posting permission; do not add one. Payment receipts and credit notes must consume verified provider/issued invoice/ledger projections, not client-supplied status, UTR, tax, balances or credit note identifiers. Distinguish original member receipt aliases from platform SaaS. Legal numbering, verified settlement and full versus partial reversal policy remain required before activation. backend/database-architecture/entity-phase1/phase6/platform-ledger-verification.json.

### FCR-014 — conditional evidence source update
Receipt and full-credit-note candidates now have source entities, but remain unregistered and insert-blocked. Original ZIP types do not prove settlement or legal issuance; provider identity/signature/replay rules and approved account/numbering/tax/reversal contracts remain mandatory. Do not expose success flags or derive balances from mutable UI data. Full/partial credit semantics, invoice issuance and outbox/audit integration require approved contracts. No frontend changes. backend/database-architecture/entity-phase1/phase6/conditional-financial-evidence-verification.json.

## Phase 7 — Conditional quota request source (partial)
- Source commit af714d3ce9c7340d815206b3b48cc2e29c16469b. Owner-local MASTER_DB candidate, 22 columns including base columns, 3 restrictive FKs, 6 checks, 3 indexes, 2 write-blocking triggers and 1 function. Unregistered; no writes, quota grants, add-on charges, public API or frontend changes. All DML and TRUNCATE are blocked until a separately reviewed additive activation migration. Rule 67/77 open: original frontend approval/rejection endpoints and approvedLimit/addonFeeMonthlyInr payload verified as client declarations only; host must freeze authoritative usage/limit source, base units, signed actor, permission, concurrent review CAS, currency/minor-unit conversion, billing/outbox/audit and response shape. Usage overview 12-resource projection and feature governance still pending. Do not use UI snapshots as quota authority or convert money by guess.
- Four exact-blob local Node tests passed; full semantic compile, PostgreSQL, Jest and runtime not run. npm run test:phase7-quota-domain. Evidence: backend/database-architecture/entity-phase1/phase7/quota-candidate-verification.json. No formal closure.

## Phase 7 — feature governance conditional source
- Source 5511eed0756b317a102e2204dadc703e122352df; 3 entity sources and 3 owner-local migrations, 34 columns, 4 restrictive physical FKs, indexed logical TENANT_DB branch reference, 11 checks, 2 unique constraints and 2 partial unique indexes. Global registry core; feature default/tenant override business data in respective leaves. All unregistered and DML/TRUNCATE blocked. No API, seed data, live grant, or frontend changes. Use only explicitly reviewed additive activation migration after host freeze.
- Original frontend API and hierarchy tests verified: platform OFF absolute; branch over tenant; active authorized override over named tier. Mock module/tenant IDs and 23-versus-16 module fixture/count discrepancy must be reconciled, not seeded. API guard simulation is not live authorization. Plan-specific entitlement candidate and CUSTOM tier need authoritative plan mapping; unknown/CUSTOM denies in candidate. Do not treat endpoint metadata as permission or bypass RBAC. Expired/deleted overrides ignored; duplicates, invalid scope, unavailable provider deny. No environment toggles or stale cache. Host must bind tenant/branch authority, provider, signed actor, permissions, CAS and audit/outbox before activation. Role-core adapter not yet bound. Rule 67/77 remain open.
- 12/12 local Node tests run on four exact committed blobs; npm run test:phase7-feature-policy. Full semantic compile, TypeORM/Jest, PostgreSQL DDL and NestJS not run. Evidence: backend/database-architecture/entity-phase1/phase7/feature-governance-verification.json. Phase 7 partial; quota authority, plan entitlement, usage projection and formal closure pending.

## Phase 7 — explicit plan entitlement, quota review preview and usage projection
- Source 0557c1d87b0c76b4b32ed229677ed2207d337809. Added 1 conditional plan-feature entitlement entity and migration (11 columns including base, 3 restrictive FKs to plan/feature/user, 1 composite unique, 1 revision check, 2 indexes, 2 write-blocking triggers). Features-overview owns it; no sibling writes/imports. No registration or activation. Candidate explicit mode requires matching plan/feature revisions and current active/trial subscription; missing, duplicate, stale or unrelated row denies; legacy tier mode retained and not live. CUSTOM requires explicit row. Approval of authoritative tier versus plan mode, plan version/grace policy and verified override actor/RBAC/provider remains necessary.
- Quota review preview validates request CAS revision, authoritative quota revision and scope, maker-checker, exact approved limit within proposed bounds, rejection reason. No actual approval, grant, fee calculation or ledger mutation. Original approval/reject POST includes idempotency key, not a frozen atomic host contract. Frontend needs explicit revision and exact quantity/money units, signed actor and canonical response agreement. Usage Overview projection returns 12 keys with exact decimal strings, 80/90/100 severity (zero limit conservatively exceeded), explicit UNAVAILABLE for unverified data; frontend currently expects number fields and supplemental details, so do not wire it before contract freeze. Metric owners, detailed telemetry, windows/units/freshness, aggregates, quota transaction/billing, audit/outbox and role flag provider remain open.
- 17 new + 8 regression tests passed using nine exact Git blobs. Domain-only strict tsc passed (five pure TS domain files); full TypeORM/NestJS/Jest/PostgreSQL not run. npm run test:phase7-plan-quota-usage; npm run test:phase7-feature-policy. See backend/database-architecture/entity-phase1/phase7/plan-quota-usage-verification.json. Phase 7 remains partial, no production DDL or frontend modifications.

## Phase 7 — scoped internal adapters
- Source 30d2d320adb2e14b41b2465e423f212aa73bf9a6; three owner-local services plus role-core flag forwarding adapter and four test files. Feature provider authorizes and checks key/scope/freshness before explicit entitlement evaluation; default deny on errors. Usage service derives plan and configured metric contracts from trusted authorization port; failed source remains unavailable, cross-scope results reject. Quota preparation authorizes before reads, checks request and quota scope/revision, derives actor from port; no mutation/charge/transaction or public API. Role-core contains no business rules or ORM entity.
- All ports remain unbound to host; do not enable live frontend routes or conditional migrations. Rule 67 remains open: signed actor/permissions, provider snapshot authority and override approvals, metric sources/units/windows/freshness and deadline policy, quota atomic CAS/idempotency/billing/audit/outbox contract and exact response envelope still require reconciliation. No new dependencies or frontend edits.
- 18/18 Node mock-port tests passed; 14 exact committed blob hashes matched, strict tsc passed for ten service/domain files only. Full ORM, PostgreSQL, NestJS and Jest not run. npm run test:phase7-scoped-adapters. Evidence backend/database-architecture/entity-phase1/phase7/scoped-adapters-verification.json.

## Phase 7 — registered plan-limit read persistence (partial)
- Source 6babb7e39d0309b27511b98d0ca4389105859f74. Usage-overview owner-local read-only repository queries existing MASTER_DB libraries, subscriptions and plans using parameterized tenant-scoped joins, expected database identity and authorization port. Seven configured plan limits (branch/admin/staff/member/storage/SMS/WhatsApp), exact decimal strings and null distinction, source revisions and database observation time. No new entity/migration, sibling mutation/import, live usage, quota grant or public API. Active/trial only is a conservative candidate design; grace/past-due, plan versioning, add-on/effective limits and real signed actor scope remain to reconcile. Do not substitute base plan limits for effective quota or fabricate counters; frontend requires all twelve resource groups, detailed fields and aggregates. Rule 67 remains open.
- 6/6 actual local Node mock-query tests passed, strict tsc for repository passed, integration harness syntax checked; all 3 Git blobs match locally verified files. npm run test:phase7-plan-limit-read; npm run build:persistence; npm run test:phase7-plan-limit-postgres uses LIBRARY_USAGE_PLAN_LIMIT_TEST_DB, empty disposable database named library_test_*, verified TLS, explicit LIBRARY_TEST_ALLOW_DDL=YES_I_CREATED_A_DISPOSABLE_DB. PostgreSQL harness written not run; full TypeORM, Jest and NestJS deferred to host runtime. No production DDL. Evidence backend/database-architecture/entity-phase1/phase7/plan-limit-persistence-verification.json.

## Phase 7 — conditional feature snapshot and pending quota read persistence
- Source 22312a5b81eba27771daecb2805cc6239692e01c; two owner-local SELECT-only SQL repositories, two owner-local unit test suites. Feature reader uses one scoped MASTER_DB query over libraries, subscriptions, plans, feature definitions/defaults/entitlements/overrides; binds exact revisions, active subscription/plan, tenant and logical branch ID, stored actor and revision evidence via an unbound host port. Quota reader selects only pending request identity, scope, resource, exact bigint-string limits, revision and submitter. Both authorize before scoped reads, verify database identity and reject malformed/ambiguous data; no sibling mutations or cross-database joins. No new schema, no activation, no public API or frontend edits.
- Candidate tables remain unregistered/write-blocked. Host must verify signed actor authorization, branch ownership, exact stored decision/revision evidence and freshness before any flag grant; effective quota/consumption sources, atomic review CAS/idempotency, billing, audit/outbox, actual frontend DTO contracts still open. Do not treat internal snapshot as DTO or preview as approval. Rule 67/77 open/unchanged; no dependency additions.
- 13/13 local mock-query tests passed; four new Git blobs matched exactly, strict tsc passed for two repositories against four existing domain sources (hashes matched prior committed evidence). PostgreSQL, full TypeORM/NestJS and Jest DEFERRED_TO_HOST_RUNTIME; npm run test:phase7-candidate-snapshot-read. Evidence: backend/database-architecture/entity-phase1/phase7/candidate-snapshot-persistence-verification.json. Phase 7 PARTIALLY_DELIVERED_BLOCKED; no formal closure.

## Phase 8 — conditional Security entity cohort (Phase 7 remains blocked)
- Source commit 2483d78de573b53b8ffa84ab1a017411dd2f0881. Five owner-local entity and migration sources: IP rules, login policy, password policy, MFA policy, threat records. 55 columns, 5 restrictive actor FKs to existing core users, 24 checks, 3 unique constraints, 1 partial unique index, 8 non-unique indexes, 10 fail-closed triggers. MASTER_DB / MASTER_GLOBAL candidate; no new tenant or duplicate identity/audit tables. No live registration, DML, TRUNCATE, seed, auth weakening or frontend change. Original proposal PLATFORM_SCOPED refined to platform-global policy/report storage in overlay; actual authorization remains unverified.
- Original frontend verified: login and password policy PUT with If-Match and idempotency; IP POST accepts client addedBy (must use signed actor instead); password requireNumbers absent from network DTO; MFA method/admin/step-up toggles and recovery-code workflow need contract repair, client Math.random recovery code generation must not be trusted. No FIPS or security assurance inferred. Canonical MFA method codes require explicit mapping. Threat strings/detection source/status workflow unresolved. Security settings aliases, sessions and audit must use canonical owners. IP overlap, trusted proxy and safe lockout, credential baseline and recovery, immutable audit/outbox and CAS contracts pending. Do not activate policy tables or use conditional schemas as enforcement.
- Local command npm run test:phase8-security-schema equivalent ran 15/15 Node mock-migration/static tests (15 exact Git blob hashes matched); 15 TS files syntax-transpiled with zero error diagnostics, not full semantic compile. Host-only harness npm run test:phase8-security-postgres after npm run build:persistence requires LIBRARY_SECURITY_TEST_DB empty explicitly opted-in disposable library_test_* database and verified TLS. Harness syntax checked; PostgreSQL/TypeORM/Jest/NestJS runtime DEFERRED_TO_HOST_RUNTIME. Evidence backend/database-architecture/entity-phase1/phase8/security-cohort-verification.json. Rule 67 open; no new packages. 39 total entity sources (27 registered, 12 conditional), 36 no-source candidates, 1 no separate table; 27 total migrations (16 registered, 11 conditional). Delivery PARTIALLY_DELIVERED_BLOCKED.

## Phase 8R — WET/source corrections (partial, Phase 9 NOT_STARTED)
- Source checkpoint 884ceace55eff8d8f2363ac27c194bb04befdd84. Rule 39A permits canonical global platform owners under src/core, not business logic in role-core. Audit read 39 actual owner entity sources, 27 migration sources and 27 explicitly included owner-local business files; baseline 2,161 TS/MJS paths inventoried, not a full source-content audit. No new or duplicated table owner; 27 registered + 12 conditional entity sources. All active registered migrations unchanged.
- Canonical role flag adapter now `src/backend-superadmin/superadmin-core/superadmin-services/superadmin-core-feature-flag.service.ts`; old root implementation and duplicate test paths removed. Lowercase UUID scopes + feature-key syntax validation; no forwarded arbitrary actor/permission fields; literal true required. BaseEntity compatibility file contains type aliases, not duplicate runtime classes. Tenant registry service and CAS repository share legal transition/int32 revision policy; transaction current_database checked, returned row verified before audit. No host authority or public endpoints fabricated.
- Ten unregistered Phase 7/8 conditional migrations repaired: transactions required; Phase 7 five additionally qualify public schema and lock before emptiness check/drop. No DDL run. If any candidate was manually applied outside the active registry, reconcile historical checksum and prepare additive repair rather than blindly replay. Preserve all existing activation blocks.
- Actual Node tests 61 passed / 0 failed; 39 exact Git blob matches (including unchanged dependencies and entities read by tests). Strict tsc passed for pure flag/lifecycle subsets only. Host commands: npm run audit:wet-source -- --details; npm run test:phase8r-feature-flags; npm run test:phase8r-conditional-migrations; npm run test:phase8r-tenant-registry; npm run test:phase8r-audit-tool; npm run typecheck. Audit tool tested with fixtures, not executed on full checkout. Full TypeORM/PostgreSQL/NestJS/Jest DEFERRED_TO_HOST_RUNTIME. No frontend changes/new packages. No claim of all eight packages formally closed. Evidence backend/database-architecture/entity-phase1/phase8r/wet-source-repair-verification.json.

## Phase 8R continuation — idempotency and static architecture verification
- Source 2e71cf0caffdeb8ad17e79659019964dd8fb5d6a. Shared `CoreIdempotencyTransactionRepository.run` snapshots identity before awaits, validates actual reservation/selected/completed row identity and int32 revision, preserves exact retry semantics and rolls back on corrupt results. No new dependencies or APIs. WET AST audit now checks additional literal import forms, conditional migration registration, named FK length/composite joins and index/drop ownership.
- 75/75 Node tests in verified local subset, 41 exact source/test blob matches; 2169 remote source paths inventoried, not a full source-content audit. Transpilation of idempotency source for mock-query tests is not full TypeORM semantic compilation. PostgreSQL/NestJS/Jest/runtime DEFERRED_TO_HOST_RUNTIME. Existing 16 registered migrations unchanged; no conditional activation. Prior 8R evidence preserved at backend/database-architecture/entity-phase1/phase8r/wet-source-repair-verification.json. Current evidence backend/database-architecture/entity-phase1/phase8r/continuation-regression-verification.json.
- Phase 8R PARTIALLY_DELIVERED_BLOCKED; complete checkout audit, full semantic/runtime checks, and authoritative host contracts remain outstanding. Phase 9 NOT_STARTED. Original frontend unchanged.


## Phase 9 resilience contract reconciliation

No frontend edits. Before activation, freeze exact backup request/response and scope semantics, tenant identity, restore status and sandbox proof, exact bigint transport, nullable scheduling metadata and legal hold actions. Do not expose internal storage references or provider credentials; use verified projection contracts. No mock fallback may be treated as production evidence.


## Phase 9 import/export contract gaps

Verify actual uploaded file reference, MIME/content and upload ownership; request metadata alone is insufficient. Branch authorization and exact bigint transport require frozen contracts. No plaintext encryption password or internal artifact reference is returned. Cancellation lifecycle, snapshot ownership and safe error redaction require approved contracts. Frontend unchanged.


## Phase 10.1 integration providers

Frontend source recovered from matching archive. Gateway PATCH accepts credentials and lacks a verified host custody/response contract; fallback code merges submitted credentials into credentialsMasked and synthesizes a successful ping when network requests fail. Production must not do either. Specify masked-only responses, real ping evidence, provider/environment identity, nullable last ping representation, signed actor, concurrency/idempotency and secure credential submission before activation. No frontend changes authorized by this checkpoint.


## Phase 10.2 plan provider entitlement contract

Original frontend GET/PATCH uses planId/providerKey/isAllowed, mock plan aliases (plan_free etc.), and fallback returns successful writes even when API requests fail. Provider metadata distinguishes environment; plan tier labels also require an authoritative mapping. Resolve exact UUID and provider account/environment identity, revision/CAS and idempotency scope; never treat fallback as successful production mutation. Frontend unchanged.


## Phase 10.3 API keys contract

Original frontend uses Math.random and local success fallbacks after failed issuance, rotation and revoke calls. Never use these in production; reject failed calls, require server-generated secret and never replay/log/cache it. Confirm roleScope to signed service-account identity and allowed permissions, rate limit and CIDR semantics, exact masked key projection, revision/CAS, actual rotation grace period (mock claims 24h), revocation propagation and one-time response retry contract. Candidate pk_v1_ prefix is not a frozen frontend contract. No frontend edits.


## Phase 10.4 rate-limit policy contract

Original GET/PUT interface exposes five fields but PUT fallback reports success after API failure. Do not report unpersisted policy changes as successful. Verify numeric bounds, zero quota, empty allowlist meaning, exact CIDR normalization, revision/idempotency and authoritative propagation state. No frontend changes.


## Phase 10.5–10.7 webhooks

Original client fabricates registration, ping 200 and retry success on network failure. Production must report actual outcomes. Verify event catalog mapping, tenant/actor authorization, secret masking, derived success rate, nullable timestamps, redacted error codes, no raw payload/response snippets, and idempotency. Frontend unchanged.


## Phase 10.8 diagnostic projection

Existing frontend logs request raw request/response payloads and free-form endpoint labels. Do not expose secrets or payload snippets. Resolve an approved redacted DTO, route template allowlist, provider identity and nullable status/latency without fabricating success. Frontend unchanged.


## Phase 11.1 Notices contract

Superadmin response adapter hardcodes postedBy and derives Active/Expired via local midnight; it ignores actual actor and marks missing expiry Expired. Form requires a calendar date while API allows omission, and update lacks an explicit revision. Confirm timezone, null/omitted semantics, true posting identity, revision/idempotency and shared role-specific visibility; do not assume ALL_ROLES broadcast authority. Original frontend unchanged.


## Phase 11 notification and support contract gaps

Notification client includes demo/test preview results; never use these as real delivery evidence. Freeze branch identifier and ownership, target recipients, role mapping, per-recipient read/delivery state, template variant provider IDs and approvals, request actor and idempotency scope, provider costs and analytics denominators. Support GET/POST adapter exposes only basic ticket fields while detail UI contains lifecycle actions, escalation, messages, attachments and privileged grants. Freeze authoritative tenant scope, signed actor, internal-note isolation, attachment custody and safe download, resolution/reopen transitions, SLA and access grants before implementing endpoints. Original frontend unchanged.


## Phase 12 Settings / promotions contract reconciliation

General PATCH/reset sends all domains and a scrubbed bypass field; freeze owner-specific DTOs and reset orchestration without storing the bypass key. General settings and Branding display names/assets must not compete for canonical ownership. Branding form tagline/accent exceeds adapter displayName/primaryColor. Library configuration list/ID PUT has no libraryId; freeze platform defaults versus tenant operational settings, normalize color tokens, ISO currency codes, timezone labels, penalty units, UPI custody, revision and actual authorization. Promotions usage count and coupon code UI cannot prove a redemption event; freeze apply/cancel/reversal, atomic max-use and subscription identity. No frontend changes.


## Phase 12 Branches directory contract

Current list/detail API omits authoritative library binding; adapter fabricates default library ID/name, manager/admin/contact, plan and metrics when metadata is absent. Freeze global directory versus explicitly tenant-scoped query, signed scope and complete response with real owner-derived fields. Preserve unknown/null capacity, no fixture metrics or names, canonical manager identity rather than arbitrary name/email/phone, and verified revision/If-Match semantics. Frontend unchanged.


## Phase 12 Branch mutation contract

Freeze trusted library scope and canonical manager user identity instead of resolving from arbitrary contact fields. Create/edit input must distinguish branch-owned profile, quota/capacity reservation, shifts and allowed-module ownership; do not silently drop features. Require revision/CAS and durable idempotency/audit. Lifecycle and branch closure require authoritative dependency checks; the client-supplied `memberDues` is not evidence of settlement. No frontend changes.


## Phase 13 Plans Pricing Catalog contract conflict

Canonical `superadmin_plans_pricing_catalog_features.md` still marks durable API contract blocked; newer API adapter calls GET/POST/PUT with narrow numeric price payload and If-Match. Freeze exact response/request and permissions, bigint/number bounds and yearly null behavior, rich pricing/options/limits, lifecycle and existing subscription side effects before public APIs. Do not silently drop form fields or turn local preview into real pricing changes. Original frontend unchanged.


## Phase 13 Promotions and Plans transport freeze

Promotions canonical feature specification says BLOCKED_BY_SUPPLIED_SCOPE but adapter advertises GET/POST/PUT with only code/description/active. Freeze authoritative full fields, fixed vs percent amounts/currency, expiry, maxUses, usage/reversal semantics, revision, pagination and access policy. Preserve exact bigint/numeric and null semantics; do not replace unknown usage with fixture count. Catalog changes require subscription side effect and retirement contracts. Original frontend remains unchanged.


## Consolidated Phase 13 command-service handoff

Both Plans command services and isolated unit suites are implemented conditionally. 56/56 local tests passed; 14/14 tested source hashes verified. No public route, production provider, authorization adapter or audit/outbox binding is activated. See backend/database-architecture/entity-phase1/phase13/plans-consolidated-command-verification.json and backend/database-architecture/entity-phase1/phase13/plans-activation-decision-package.md for the one consolidated activation checkpoint, proposed transport corrections and remaining Phase 12 decisions. Do not repeat internal primitive work. Full build and live PostgreSQL remain unverified.


## Approved Plans metadata transport amendment (backend candidate, frontend mutual freeze pending)

The approved backend design uses the candidate catalog and promotions GET/POST/PUT paths already identified in inventory. No public route is registered. For plan creation/replacement send the complete camelCase metadata object: name, currency, monthlyMinor, yearlyMinor, halfYearlyMinor, branchLimit, memberLimit, adminLimit, staffLimit, smsCredits, whatsappCredits, storageLimitBytes, apiAccess, exportAccess, advancedReports, freeTrial, trialDays, backupPolicy, supportLevel, tierType, isPopular, active. For promotions send code, description, active, discountKind, discountAmountMinor, currency, discountPercent, expiresAt, maxUses. Explicit nulls preserved; monetary/storage integers are canonical decimal strings and percentage is exact four-decimal string. expiresAt is null or canonical UTC YYYY-MM-DDTHH:mm:ss.sssZ. Replacements require quoted If-Match revision and UUIDv4 Idempotency-Key; creates require key. List input afterId/limit maps to owner-local keyset page, integer limit 1–100. Successful mutation response contains canonical success/message/data/requestId/statusCode and data is exact stored snapshot with id/revision. Matching retries preserve original response/request ID. HTTP header binding/error mapping, authoritative rich derived fields and compatibility tests remain pending. Do not present unknown redemption count, MRR, tenant usage or entitlement as zero. Original frontend unchanged; actual feature/API files unavailable at this branch, so this is not a verified mutual contract.

## Superseding Plans list transport (Rule 94)

The proposed public afterId/limit contract above is superseded by numbered page/limit (positive page, limit 1–100) and canonical pagination meta with actual database total. Internal keyset API remains internal. Existing full metadata, If-Match, UUIDv4 idempotency and exact monetary semantics retained. The canonical frontend files were unavailable for mutual verification; no frontend changes made. See backend/database-architecture/entity-phase1/phase13/plans-http-outbox-verification.json.


## Plans host/quote checkpoint

No new public quote or redemption route. The internal quote must not be used as a billing authority or exposed as fabricated usage. Both external API acceptance test sources have been added; real frontend contracts/selectors and mutual compatibility remain unverified. No frontend edits. See backend/database-architecture/entity-phase1/phase13/plans-host-lifecycle-quote-verification.json.


## Phase 12 continuation — notice metadata persistence candidate

Source commit: `92e3876bbeabbe0d9025ccc7e713929a9d2c6bc6`. Owner-local metadata mapper, transaction check, read/write repositories and query/command services now implement bounded list/detail, parameterized create/replace/soft-delete, optimistic revision, master DB isolation and authorization callback checks. Read count and rows share REPEATABLE READ; fresh final authorization check prevents disclosure when denied. Commands use UUIDv4 key and immutable SHA256 fingerprint, require host durable retry and transaction-bound audit/outbox callbacks; those callbacks remain unbound, not a production implementation of shared infrastructure. Existing conditional notice migration still blocks INSERT/UPDATE/DELETE/TRUNCATE; unchanged. No new audience entity, role mapping, broadcast writer, public route, or schema activation: existing frontend inventory does not verify shared owner, audience linkage or fanout. No direct sibling imports and no added dependency. 21/21 SQL/host-double tests, strict isolated compilation of eight source files; seven source/test and two dependency blobs match. Full checkout, framework build and live verification pending. See `backend/database-architecture/entity-phase1/phase12/notices-metadata-persistence-verification.json`.


## Remaining persistence candidates — source coverage checkpoint

Source `554b7ae56b9d86a470ed6402cb2351e6e43ac173`: all four remaining R3 candidate entity/migration source pairs created. Count 75/75 candidate sources (27 registered, 48 conditional); 52 migration sources (17 registered, 35 conditional). This is source coverage, not schema activation or functional completion. Notice target_role becomes target_role_id (FK to roles), explicit library or role required, branch logical reference requires library; no automatic broadcast. Notification recipient identity is user UUID only, unique per notification, no raw contact fields; external recipients and delivery granularity remain unresolved. Diagnostic SQL candidate stays unregistered under shared observability; no payload or header columns, no writer, actual central route allowlist and retention authority unresolved. Support grant candidate stays unregistered under shared authorization, ticket/library composite FK with an additive unique constraint on the conditional parent ticket, distinct grantor/grantee, required unique audit reference, expiry/revocation, hidden bounded justification; no privilege evaluator or grant writer. Every candidate migration denies all DML and TRUNCATE, transactional rollback locks and refuses nonempty tables. Never register independently of verified parent dependencies and authority gates. No frontend or registered migration changes. 20/20 isolated migration QueryRunner double tests, 12 exact source/test blobs, strict compile against local TypeORM shape. Live database and full build not verified. See `backend/database-architecture/entity-phase1/phase12/remaining-entity-candidate-verification.json`. Formal Phase12/13 closure remains blocked; next action is activation prerequisites and verified host composition, not another round of missing entity scaffolds.


## Remaining functional Phase 1 — onboarding and authenticated profile

Source commit `8c61feb3d98f7e5d87d1732090c35cdf5605ecad`. Original frontend ZIP recovered read-only, SHA-256 9ad8462c3761465147a17ca87a25fca6ee449ffc85c43e7b72bf7d1f98d5c01d and ZIP integrity passed. Onboarding adapter GET/POST /api/v1/superadmin/libraries/onboarding-setup conflicts with its canonical feature document's BLOCKED_BY_SUPPLIED_SCOPE preview status. Internal validated creator-owned unlinked draft create/list/detail/CAS replacement implemented; price converted exactly to integer INR minor units, max 100 shifts/plans, no tenant DB, seat or fee plan provisioning. Internal replacement is not an inferred public endpoint. My Profile page and schema expect fullName/email/phone; live adapter instead expects displayName/contactEmail/timezone and first array row, while UI submit has local-only success message. Canonical shared users owner is used for self-only read and display-name revision CAS, with email/phone read-only. FRONTEND_CHANGE_REQUIRED: reconcile profile response/identity, actual save action, verified contact-change workflow and eliminate hard-coded security authority claims; no arbitrary user selection, fabricated timezone, avatar, password, MFA or device action. Both use explicit provisioned platform permissions, verified actor/session, Redis lease and durable authorized replay, audit and registered redacted metadata outbox in same transaction. No public route registration or mutual contract freeze. 142/142 isolated tests, 9 matching source/test blobs; strict modified closure compiled against temporary TypeORM shape. No actual PostgreSQL/Redis/JWT or full NestJS build. Full checkout/cumulative archive unavailable. Evidence: `backend/database-architecture/remaining-functional-completion/phase1/onboarding-profile-verification.json`. Active Libraries domain remains incomplete, Phase 1 remains active; Phase 2 not started.


## Remaining functional Phase 1 — Libraries directory filter boundary

The supplied API is explicitly preview-only. Internal name/city/code and status filtering exists, but no frontend transport is enabled. Do not map `Active`/`Maintenance` to a public API until mutual contract freeze; define filtered and unfiltered counts and canonical status mapping. Owner-name search requires an explicit privacy-aware authorization and projection decision; plan filtering requires the subscription owner contract. No frontend file modified.


## Remaining functional Phase 1 — draft organization mapping

The supplied create-account form declares organization fields, including `timeZone`. Internal canonical organization configuration persists legalBusinessName, ownerName, contactEmail, contactPhone, address, state, postalCode, countryCode, timezone, taxRegistrationNumber, websiteUrl. Public mapping, nullability, distinct permission and response contract require Rule 67 freeze; country label must not be treated as country code, and organization status must not drive activation. Library name/code/city remain under existing draft owner. Logo storage and account invitation require separate owner contracts. No frontend change was made.


## Remaining functional Phase 1 — provisioning completion boundary

Controlled migration source is internal. Do not display `provisioned`, invitation credentials, branch counts or business activation from REQUESTED metadata or from source-only verification. Actual worker and business activation/identity/bootstrap owner contracts are pending. No public API or frontend change was made.


## Remaining functional Phase 1 — organization detail and provisioning recovery

The internal organization detail operation now has a separately configured sensitive-read permission and redacted audit, but no public route or response DTO is frozen. Define explicit nullable field handling, permission contract and UI failure behavior before network wiring. Provisioning recovery is internal only; do not present registry ACTIVE as business activation. Original frontend remains unchanged.


## Remaining functional Phase 1 — provisioning retry boundary

Retry is an internal operation only; public endpoint and frontend request/response contract remain unfrozen. Expected revision refers to the registry revision, not the library revision. An accepted retry is not proof of successful provisioning or library activation. No frontend changes.


## Remaining functional Phase 1 — provisioning processor and integrity checks

Internal recovery lifecycle does not add frontend transport, progress events or activation authority. Existing frontend remains unchanged. A verified public provisioning status and error contract is still required before network integration.


## Remaining functional Phase 1 — pool budget

No frontend/API change. Temporary backend pool contention is an internal provisioning recovery condition, not evidence of library activation or a new public error contract. Production transport/status mapping remains pending.


## Remaining functional Phase 1 — library creation wizard and directory

The current `SuperadminLibrariesCreateAccountUtils.ts` fabricates tenant IDs, invitation tokens/URL, counts, revenue, GST and status using preview data; `SuperadminLibrariesCreateAccountModal.tsx` uses a timer, not a network request. These values must never be authoritative. Replace preview execution only after verified API, identity/invitation delivery, branch bootstrap, plan and activation contracts. Map UI Pro label to canonical PROFESSIONAL only in frozen transport, and allow null plan association/retired indicator. Owner search requires separate permission; no owner contact data returned by enriched projection. Configured DRAFT receipt does not mean provisioned. Original frontend unchanged.


## Remaining functional Phase 1 — pending account invitation

The Create Account preview cannot generate a trusted tenant ID or invitation token/URL. The backend now has internal pending identity, exact scoped role assignment and digest-only invitation creation, not public delivery or activation. Frontend must not display activation success, login credentials, invitation URL or MFA enforcement as verified from the creation receipt. Login ID, password setup/redemption, secure delivery, role configuration and transport contracts remain unresolved. Original frontend unchanged.
