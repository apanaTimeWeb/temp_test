# FRONTEND_CHANGE_REQUIRED — Plans Pricing Catalog
Status: PROPOSED_HANDOFF / NOT_MUTUALLY_FROZEN
Source revision: bfdfd1ac466ecfcb2e1162e26a69df63581ad0ba
Branch: gpt-superadmin-backend-review
Authority: Execution V6.4 Sections 2A, 7, 20, Rule 67; Architecture V1. This is a backend-side integration handoff, NOT an amendment to the canonical frontend contract, not a deployed API guarantee, and not a completed Stage 2 audit.
Frontend writes: 0. Backend business writes in this recovery: 0.

## Verified reason for the hard stop
Canonical frontend `frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/superadmin_plans_pricing_catalog_features.md` (blob 43125760d7c015b6832a44b285db7aaea6dd7ed5), API Contract: BLOCKED_BY_SUPPLIED_SCOPE. Mutation Inventory: local preview only. API adapter `frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.api.ts` (blob 777159767fd1fadeb3e8a93121eda15158e53a1d) explicitly requires approved endpoint, request schema, response schema, authorization contract and has networkCallsEnabled:false. No backend response can cause a client that never sends a request to persist or display database data. A hidden compatibility endpoint or fabricated successful response cannot fix this. Frontend canonical owner must approve and amend its document first; backend mirror follows in same owner-controlled commit/PR as required by Rule 67. This agent cannot change frontend files under V6.4 Section 2A. Do not set active_module_baseline_frozen:true prematurely.
The earlier bounded source repairs remain in branch history and have isolated regression evidence; earlier pre-freeze inspection and repair were out of sequence under Section 7/approval gate. They are not certified Stage 2 or approved consolidated RBG closure. Do not delete existing features, undo verified behavior, or retroactively mark the gate passed.

## Existing backend design retained (not a frontend approval)
Evidence: backend/database-architecture/entity-phase1/phase13/plans-approved-metadata-activation-verification.json and plans-http-outbox-verification.json. Retain exact minor-unit strings and explicit nulls, configured currency allowlist, numbered pagination, quoted revision, UUIDv4 idempotency, centralized verified JWT/RBAC, durable replay, audit/outbox, subscription reference protection. Physical owner: MASTER_DB public.superadmin_saas_plans; subscription owner is separate. No automatic subscription repricing, no new permission IDs or routes, no automatic mock seeding.
Proposed transport for owner review based on existing candidate routes and approved backend design:
- GET /api/v1/superadmin/plans/catalog?page=1&limit=20&format=json: 200 canonical ApiSuccess with data array of PlanWireRecord and meta {total,page,limit,totalPages,hasNextPage,hasPrevPage}. Current parser default 100, proposed explicit client limit 20; do not change default without review. All-page KPI scope and additional filters require separate contract review; search repository not wired.
- GET /api/v1/superadmin/plans/catalog/:id?format=json: 200 complete PlanWireRecord and ETag; existing detail is a candidate and not a separate active screen.
- POST /api/v1/superadmin/plans/catalog: exact full PlanWireDraft, Authorization Bearer and Idempotency-Key UUIDv4, no If-Match; 201 canonical envelope containing saved record, ETag. 
- PUT /api/v1/superadmin/plans/catalog/:id: exact full PlanWireDraft, Authorization Bearer, Idempotency-Key UUIDv4, If-Match quoted revision; 200 canonical envelope containing saved record and ETag.
- Matching authorized replay returns original status/body/requestId and X-Cache: IDEMPOTENCY_HIT. No idempotency key on GET. Stale revision/payload mismatch 409. Canonical validation 400 with field messages (current generic request error remains a repair item), 401,403,404,429,500/503 as applicable. Exact status/error-code matrix must be accepted and audited; not an exhaustive verified API contract.
- Rule 117 format=rag returns text/markdown for successful GET, separate from JSON envelope; errors remain canonical JSON. No new UI RAG control implied.
- Canonical success {success:true,message,data,requestId,statusCode?,meta?}; canonical failure {success:false,message,data:null,error,errorCode,statusCode,requestId,validationErrors?}. No raw exception leakage.
- Actual host permission identifiers and trusted identity provision must come from verified host configuration. Platform scope; never accept actor/role/gymId/branchId from caller input. No guessed IDs, no allow-all policy.

### Candidate exact wire field table (existing backend transport, not new business policy)
| Field | Type | Frontend mapping / notes |
|---|---|---|
| id | UUID string, response only | server generated, never local preview ID |
| revision | nonnegative int32, response only | quoted If-Match on update |
| name | string | preserve approved name validation; UI 1–60 vs storage 1–200 requires deliberate boundary reconciliation |
| currency | uppercase 3-letter string | actual configured allowlist; UI INR preview does not prove allowed currencies |
| monthlyMinor | nonnegative int64 decimal string | price; exact conversion, not floating multiplication |
| halfYearlyMinor | decimal string or null | priceHalfYearly |
| yearlyMinor | decimal string or null | priceAnnual |
| branchLimit | nonnegative int32 or null | branches; preview positive only, null/zero policy pending |
| memberLimit | nonnegative int32 or null | members; preview positive only, null/zero policy pending |
| adminLimit | nonnegative int32 or null | adminUsers |
| staffLimit | nonnegative int32 or null | staffUsers |
| smsCredits | nonnegative int32 or null | smsCredits |
| whatsappCredits | nonnegative int32 or null | whatsappCredits |
| storageLimitBytes | nonnegative int64 decimal string or null | storage; no silent GB/GiB/unlimited interpretation |
| apiAccess | boolean or null | apiAccess |
| exportAccess | boolean or null | exportAccess |
| advancedReports | boolean or null | advancedReports |
| freeTrial | boolean or null | freeTrial |
| trialDays | nonnegative int32 or null | trialDays; existing storage requires positive if freeTrial=true, otherwise null |
| backupPolicy | DAILY / WEEKLY / REALTIME or null | Daily / Weekly / Realtime |
| supportLevel | STANDARD / PRIORITY / DEDICATED or null | Standard / Priority / Dedicated 24/7 |
| tierType | STARTER / PROFESSIONAL / ENTERPRISE / CUSTOM or null | Starter / Professional / Enterprise / Custom |
| isPopular | boolean | configured metadata, not actual subscriber popularity |
| active | boolean | no direct UI toggle; preserve existing on edit, creation policy explicit |
All 22 draft fields are required keys, including explicit null for nullable fields, under existing owner-local transport. Record adds id/revision. Storage and active/currency values cannot be guessed from missing UI fields. Full PUT must not overwrite fields omitted by the form. Exact business bounds, not just persistence ranges, remain to be frozen. Do not expose or activate operational subscription/billing mutations.

## Change FCR-001 — Canonical owner approval
Frontend file: frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/superadmin_plans_pricing_catalog_features.md
Exact location: API Contract, Mutation Inventory, Permissions and Role Rules, Known Contract Gaps, Test Coverage Map.
Current frontend behavior: durable API contract explicitly blocked, all mutations local only.
Required backend-compliant behavior: frontend owner reviews exact route/schema/header/envelope/permission semantics above, resolves open decisions below and records owner-approved revision; backend documentation becomes mirror only.
Architecture/security rule: V1 Rule 67, V6.4 Section 2A/7/Rule 67.
Required frontend change: owner-authored canonical contract revision with exact approved read/write details, all fields/nullability and no fake host capability.
API contract impact: existing candidate four routes; no additional route introduced by this proposal.
UI/UX impact: documentation-only until adapter integration.
Migration/compatibility: no DDL, no silent breaking change; both documents in same owner-controlled commit/PR.
Blocking severity: P1.
Can backend proceed without this change: NO for formal freeze/Stage 2 transition under Section 7; existing isolated backend source retained.
Why backend-only impossible/unsafe: backend mirror cannot authorize its own public API contract.
Authorization/tenant: verify platform permissions and JWT evidence, no client identity trust.
Verification: compare canonical frontend document and backend mirror line-by-line, assert approval/lock and source revision.
Dependencies: frontend contract owner, host permission owner, current architecture documents.

## Change FCR-002 — Real transport
Frontend files: frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.api.ts; frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.query_keys.ts; frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/config/superadmin_plans_pricing_catalog.url_config.ts
Exact location: SUPERADMIN_PLANS_PRICING_CATALOG_API_CONTRACT_STATUS, list/detail query-key and URL registry.
Current frontend behavior: networkCallsEnabled:false, no live call, empty URL API registry.
Required backend-compliant behavior: actual typed list/create/update (and detail where used) through approved host authenticated transport; no new speculative endpoint.
Architecture/security rule: 28, 37, 67, 83, 94, 98, 103.
Required frontend change: owner enables typed transport only after FCR-001; preserve canonical route keys, send headers and query parameters listed above; parse success and failure independently; preserve ETag and retry identity. Never embed credentials.
API contract impact: four existing candidate routes and canonical envelope; request shape above.
UI/UX impact: real loading, error, unauthorized/forbidden, empty and save feedback.
Migration/compatibility: no database migration; preview mocks remain test-only.
Blocking severity: P1.
Can backend proceed without this change: backend source preparation possible after formal freeze; NO for live frontend verification.
Why backend-only impossible/unsafe: no caller request exists; duplicate backend route cannot enable it.
Authorization/tenant: use host credential transport only; no spoofable role/permission headers.
Verification: verify real host network, all canonical statuses, request shape, stable retry key, 409 mismatch, auth-denied no mutation.
Dependencies: approved contract, configured host transport and RBAC, backend completion.

## Change FCR-003 — UI-to-wire mapping
Frontend files: frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes.ts; frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/schemas/SuperadminPlansPricingCatalogPlanSchema.ts; frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogModal.tsx; frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogModalLimits.tsx; frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogModalFeatures.tsx
Exact location: SuperadminSubscriptionPlan, SuperadminSubscriptionPlanFormValues, SUPERADMIN_SUBSCRIPTIONS_PLAN_SCHEMA, modal input/defaults and presets.
Current frontend behavior: major-unit JS numeric INR, optional fields, free-text storage, title-case display enums, no currency/revision/active fields.
Required backend-compliant behavior: distinct display/form and wire types, exact safe currency conversion, explicit nulls and stored enum mapping from table; preserve server-managed fields on edit; form cannot silently change protected fields.
Architecture/security rule: 3, 37, 67, 82A, 109, 103.
Required frontend change: owner maps fields bidirectionally, applies approved bounds and storage/trial/cycle semantics, rejects nonrepresentable or invalid values without rounding away minor units. Presets only populate draft values.
API contract impact: full PlanWireDraft and PlanWireRecord table; no loss of nullable/zero/false data. Currency/active creation policy not inferred.
UI/UX impact: correctly represent absent prices/limits, exact money, preserve user inputs; avoid fabricated default values.
Migration/compatibility: no schema alteration; preserve historical records and subscription price snapshots.
Blocking severity: P1.
Can backend proceed without this change: backend source preparation only after freeze; live integration NO.
Why backend-only impossible/unsafe: a compatibility adapter cannot reliably infer missing currency, revision, storage units or omitted policy fields from preview shape without approved semantics.
Authorization/tenant: only plan owner can mutate; no client actor field; protect subscription-linked metadata.
Verification: exact int64, null/zero/false, enum round trips, 1–60 preview name bounds vs approved API bound, trial consistency, stale revision, unknown fields.
Dependencies: FCR-001, decision list, approved storage and currency policy.

## Change FCR-004 — Replace local mock persistence
Frontend file: frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogPageClient.tsx
Exact location: lines 29–33 useState(sample plans), lines 54–101 handleSavePlan.
Current frontend behavior: local fixtures, simulated IDs, default computed prices, state map/append and preview toast; no durable request.
Required backend-compliant behavior: query authoritative server records; invoke approved POST/PUT; update UI only from persisted response, preserve editing state on failure; retry same request with same key, new intent gets new key.
Architecture/security rule: 28, 41, 67, 83, 103, 109.
Required frontend change: replace production preview data source and save path with approved transport; keep fixture harness test-only; submit exact full payload preserving existing values; prevent double submit; no synthetic success.
API contract impact: GET collection, POST/PUT candidate routes and field table, ETag/If-Match and idempotency.
UI/UX impact: actual pending and success/failure, no local preview mistaken for live plan; existing UI flow preserved.
Migration/compatibility: no automatic conversion of sample IDs or mock prices to production.
Blocking severity: P1.
Can backend proceed without this change: source preparation after freeze YES; real feature completion NO.
Why backend-only impossible/unsafe: local-only state changes never call backend, so persistence cannot occur.
Authorization/tenant: central JWT/RBAC, platform catalog; no fallback privilege.
Verification: create persists after refresh, edit survives restart, stale revision denied, retry duplicate prevented, unauthorized/failure causes zero DB writes.
Dependencies: FCR-001/002/003 and live disposable host.

## Change FCR-005 — Authoritative KPI and card display
Frontend files: frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogHeaderKpis.tsx; frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogTierCards.tsx; frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogFormatters.ts
Exact location: Header KPI calculations and TierCards cycle/entitlement rendering.
Current frontend behavior: KPIs from local sample array, fallback popular name, numeric major-unit calculation, implicit missing-value display.
Required backend-compliant behavior: count, configured popular name, minimum monthly price and maximum capacity from full agreed authoritative scope, not a partial page; display exact currency and explicit unavailable values. Backend aggregate response shape remains owner decision; no new endpoint asserted.
Architecture/security rule: 17, 67, 82A, 94, 109, 117.
Required frontend change: consume approved summary projection once frozen, preserve cycle selection and card UX, no invented popular or monetary fallback. If list is paginated, do not compute global KPI from current page.
API contract impact: existing list candidate; summary nesting/scope requires approval. Cards consume PlanWireRecord mapping above.
UI/UX impact: accurate empty/no-popular/unavailable-cycle states rather than fabricated values.
Migration/compatibility: no DDL; no new billing price policy.
Blocking severity: P1.
Can backend proceed without this change: after freeze source work YES; full UI parity NO.
Why backend-only impossible/unsafe: client calculations currently use local or partial list, not authoritative global aggregates; backend cannot correct display logic by a hidden field.
Authorization/tenant: summary same verified platform scope as approved catalog query.
Verification: empty, multi-page, no/multiple configured popular, mixed-currency, null capacity and explicit cycle prices.
Dependencies: FCR-001/002/003; approved aggregate owner semantics.

## Consolidated remaining owner decisions
Use prior recommended direction, not new approval fabrication. The user's continuation requests authorize pursuing the work, but do not independently establish a frontend owner revision or exact financial policy.
1. C03: explicit approved cycle amounts; absent optional cycle unavailable/null rather than automatic sellable discount; confirm exact precision/rounding and any discount policy.
2. C04: retain positive preview branch/member and price bounds for current UI unless owner explicitly approves zero/free/unlimited behavior; distinguish existing nullable storage semantics from UI rules, no silent conversion.
3. C05: proposed decimal GB=1,000,000,000 bytes, exact nonnegative integer wire; confirm GB/GiB and blank/null meanings.
4. C07: configured popularity flag, no inferred subscriber telemetry; approve active/all aggregate scope, multiple/no popular and mixed-currency min-price/max-capacity behavior.
5. C08: explicit trial eligibility/duration and tier policy; preserve existing trial invariant and no automatic activation.
Global role map already has 42 mapped routes, 59 backend leaves and 76 historical DB candidates; active owner and core dependency boundaries identified. Do not require unrelated domain lifecycle designs to be approved merely to study this leaf; record accounting/resilience unmapped leaves in global tracker and reconcile relevant ownership decisions. No global approval or current runtime asserted.

## Required acceptance before moving forward
Frontend owner canonical contract update/approval with the five decisions and actual permission binding evidence (not a secret value); reconcile relevant global ownership; lock active requirement IDs after complete Stage 1 semantic coverage and persist true freeze only when evidence supports it. Then Stage 2 exhaustive source audit, one consolidated RBG plan and user approval, bounded repairs, actual tests and 118-item/dynamic final re-audit. Frontend stays read-only for this backend agent. Do not start next module.

## Consolidated owner decision package — 2026-12-07
Status: PROPOSED_NOT_APPROVED. Evidence revision: 278307ec06d374c074800230d44cb6e775d543aa. This is a decision-ready addition to FCR-001 through FCR-005, not a frontend contract amendment. No production implementation, host capability, or formal Stage 1/Rule 67 closure is asserted.

The recommended option is a single coherent policy set below. Existing read-only frontend evidence: PlanSchema blob 30358abcd51ab33d9cc5725533a6596946ef31cb (lines 5–25); PageClient blob 9dfbe9b97571d34d83d54465c08a705567a548d1 (lines 29–33,54–101); HeaderKpis blob 587f185b7c7cf622caef260270f21fbf391e756a (lines 24–26); ModalLimits blob 4ab5091f448caadefe8d85be3042b8e02e2147c6 (lines 68–85); Types blob 2d47e444994a1b9593fa4d706319a8fe33c45507 (lines 33–80).

| Decision | Recommended owner choice | Acceptance examples (proposed, not executed) |
|---|---|---|
| C03 cycle prices | Persist explicit monthly, half-yearly and annual prices as decimal-string minor units. An omitted optional cycle is null/unavailable; do not silently make a computed preview price sellable. Preserve the existing preview formulas as optional draft suggestions only, requiring explicit confirmation before save. For INR, accept decimal major-unit text with at most two fractional digits; exact conversion, reject excess precision, never round a submitted price. No discount/proration policy inferred. | INR 999.25 becomes "99925"; 999.251 rejected; absent half-yearly remains null; monthly 1000 preview suggests 5400/10000 only, not authoritative prices. |
| C04 bounds and defaults | Preserve observed INR form caps as a proposed public create/edit rule: monthly 0.01–1,000,000; half-yearly 0.01–5,000,000 if present; annual 0.01–10,000,000 if present. Name trimmed 1–60 characters. Branch 1–10,000; member 1–10,000,000; optional admin 1–1,000, staff 1–5,000; optional SMS/WhatsApp 0–1,000,000 each. Null means unspecified, not unlimited; zero credit means zero; no free-plan/unlimited semantics without approval. Keep owner-local stored values readable without coercing historical records into UI limits; if edit cannot be represented, fail clearly without overwriting. Currency allowlist remains host configuration, no automatic conversion across currencies. | branch 0 rejected; member 10,000,001 rejected; credits 0 preserved; null admin not silently rewritten to 1; legacy nonrepresentable record not overwritten. |
| C05 storage | Accept explicit nonnegative decimal GB input (1 GB = 1,000,000,000 bytes), with exact integer-byte conversion and signed int64 maximum. Blank means null/unspecified; 0 GB means zero, not unlimited. Reject unrecognized units and fractional bytes; existing non-GB-aligned bytes must round-trip exactly or be preserved unchanged. | 1.25 GB -> "1250000000"; blank -> null; 0 GB -> "0"; 1 GiB or arbitrary text rejected unless a separate mapping is approved; no truncation. |
| C07 KPI and popularity | Propose active catalog records as summary scope, across all pages (not page-local). Configured popularity, not subscriber telemetry: choose flagged active plan by stable name then UUID order if multiple; no flagged plan -> null. Count active records; minimum monthly amount grouped by currency (no FX comparison), maximum of known member limits; empty/unknown aggregate -> null, count 0. Owner must approve the exact summary transport placement; proposed list metadata extension is not yet canonical, and no new endpoint is authorized. | Empty -> count 0, popular null, minimum list empty, max null; two currencies remain separate; no flag -> null; two pages produce same full-scope KPI. |
| C08 trial/tier | Preserve four tier enums STARTER/PROFESSIONAL/ENTERPRISE/CUSTOM and explicit null for unspecified tier. For freeTrial true require integer trialDays 1–90; freeTrial false or null requires trialDays null; normalize an explicit disabled-form 0 to null only at the approved client mapping boundary. No trial activation, entitlement grant, or implicit 14-day trial. | true+14 accepted; true+0 rejected; false+14 rejected; false+null accepted; null+null accepted; presets populate drafts only. |

Additional owner choices needed in the same approval: new plan active status proposed true only after deliberate owner-approved create intent; create currency selected explicitly from the verified host allowlist (no guessed default), configured popularity proposed false on create and preserved on edit unless an approved control exists. All edits preserve server-owned id/revision and fields absent from the form. Historical approved subscription reference protection remains unchanged. This is not authorization to enable payment, subscription lifecycle, plan-provider or plan-feature entitlement mutations.

### One-time cross-layer handoff acceptance
- Frontend owner reviews these proposals and the existing complete wire table/route/header/error contract above. Resolve exact summary transport and approved currencies, permission IDs, host auth transport, and create status/popularity; never include credentials or secrets.
- Frontend owner updates the canonical feature document, API, types/schema, MSW handlers and contract tests together; backend mirror follows in the owner-controlled change under Rule 67. Section 2A forbids the backend repair agent from editing those files. Existing preview UI and legitimate features are not removed.
- Approve the existing sole registered plan owner in MASTER_DB, subscriptions as a separate owner, and reconcile open relevant global scope/ownership classifications in progress.json. Documentary counts are not proof of migrations or live schema.
- After the formal Stage 1 gate, execute a fresh bounded Stage 2 source audit; publish a single consolidated RBG plan for the module. User approval of that plan authorizes continuous coding-first execution without inter-RBG approval pauses. No repair before the required gate. Missing live services alone do not block authorized source repairs.
- Runtime evidence is separate: disposable PostgreSQL migrations and rollback, actual configured JWT/RBAC/Redis, controller HTTP tests, stale revision/replay/no-write denial, full build and E2E. None of these examples were executed by this decision package.

## Owner approval received — 2026-12-07
Approval text: "Approve all recommended Module 1 contract and ownership decisions. Prepare the exact frontend-owner handoff under Section 2A, resolve remaining mandatory gates, and execute all permitted backend work without repetitive pauses. Complete Module 1 before starting Module 2."

Decision package approved by project user: C03, C04, C05, C07, C08 and additional recommended create-state, currency-selection and popularity policies in the preceding table. C12 active owner approval: sole plan owner `superadmin/plans-pricing-catalog`, `MASTER_DB`, `PLATFORM_SCOPED`, physical `public.superadmin_saas_plans`; subscription reference owner remains `superadmin/subscriptions-overview`, `public.superadmin_saas_subscriptions`, read-only from the catalog. No new table, migration, payment/subscription lifecycle, or conditional entitlement activation is authorized. The previously approved money, replay, concurrency, audit/outbox and subscription protection policies remain in force. This approval supersedes the prior pending-product-decision status, not the absent canonical frontend transport or actual host binding. Global owner decisions outside this active module are not approved by implication.

### Exact work order for the frontend contract owner (not applied by backend agent)
All paths below are relative to `frontend/src/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/`. Preserve the existing UI/navigation and preview-only behavior until verified host integration is available. No deployment or real network capability is implied by a documentation edit.

1. **Canonical document first:** `superadmin_plans_pricing_catalog_features.md`: update UI Data Requirements, API Contract, Mutation Inventory, Permissions and Role Rules, Known Contract Gaps and Test Coverage Map. Adopt the approved five policies above and the wire field table in this handoff. Retain the four route candidates from this handoff for review and freeze. Record the exact method/path/parameters/headers/body/envelopes/error codes, summary placement, permission binding and owner approval revision, not simply a change to the status string. Distinguish static agreement from runtime enablement. For the approved KPI semantics, the following concrete transport is **proposed for frontend/host owner confirmation**, not a new unilateral contract: list JSON retains data: PlanWireRecord[] and numbered pagination meta; add a typed meta.catalogSummary = {activePlanCount:number, popularPlan:{id:string,name:string}|null, minimumMonthlyByCurrency:Array<{currency:string,monthlyMinor:string}>, maximumMemberLimit:number|null}. Summary scope: entire active catalog, independent of page; stable currency order; popular name then UUID tie-break; no FX conversion. Empty scope uses 0/null/[]/null. Confirm this extension fits canonical host envelope and GET format=rag behavior before freeze. No invented endpoint.
2. **Types and schemas:** `types/SuperadminPlansPricingCatalogTypes.ts`, `schemas/SuperadminPlansPricingCatalogPlanSchema.ts`: add distinct wire draft/record and response validators, preserving existing UI types where applicable. All 22 keys required; nullable fields explicit null. Exact wire fields: name,currency,monthlyMinor,halfYearlyMinor,yearlyMinor,branchLimit,memberLimit,adminLimit,staffLimit,smsCredits,whatsappCredits,storageLimitBytes,apiAccess,exportAccess,advancedReports,freeTrial,trialDays,backupPolicy,supportLevel,tierType,isPopular,active. Record adds id and revision. Use exact decimal string money and int64 storage; no JS float rounding or inferred currency. Map price/priceHalfYearly/priceAnnual to minor amounts; branches/members/adminUsers/staffUsers to limits; storage to bytes; title-case display enums to exact upper-case wire enums from the field table. Preserve absent-vs-null-vs-zero-vs-false semantics. Display existing nonrepresentable stored values without mutation; refuse lossy edits.
3. **Transport and headers:** `api/superadmin_plans_pricing_catalog.api.ts`, `api/superadmin_plans_pricing_catalog.query_keys.ts`, `config/superadmin_plans_pricing_catalog.url_config.ts`, `contracts/host-stubs.d.ts`: actual runtime host transport is not evidenced by the ambient declaration. Confirm real host adapter returns status, headers including ETag and replay marker, typed body and canonical errors, with trusted auth. Use GET collection/detail and POST/PUT only after freeze. Send JSON Accept/Content-Type where applicable, verified Bearer credentials from host, UUIDv4 Idempotency-Key for mutations, exact quoted If-Match for PUT. Do not add tenant/actor/permission headers or embed secrets. Cache keys include approved paging/filter/scope only; invalidate list/detail after confirmed persistence, not after failure. Keep stable request key for retry of identical intent; new intent gets new key. Preserve the existing route-level feature navigation.
4. **Form and state:** `components/SuperadminPlansPricingCatalogModal.tsx`, `components/SuperadminPlansPricingCatalogModalLimits.tsx`, `components/SuperadminPlansPricingCatalogModalFeatures.tsx`, `components/SuperadminPlansPricingCatalogPageClient.tsx`: explicit create currency from verified allowlist, proposed active=true only on deliberate create, isPopular=false on create and preserve on edit; preserve active/currency/fields absent from edit controls. Existing computed cycle formulas may suggest draft prices only. No local fake ID, mock record or silent default as persisted result. Display actual pending, error, conflict and success; do not close/reset a failed form or mutate local records on rejection. Replace preview persistence only after host integration; keep isolated mock harness. No UI-only control is to be interpreted as a new endpoint.
5. **Read projection:** `components/SuperadminPlansPricingCatalogHeaderKpis.tsx`, `components/SuperadminPlansPricingCatalogTierCards.tsx`, `utils/SuperadminPlansPricingCatalogFormatters.ts`, `utils/SuperadminPlansPricingCatalogDisplayValue.ts`: approved full-scope summary, no fallback plan name or zero price when empty, separate currency aggregates, absent cycles unavailable, explicit null and false/zero display. Do not compute global KPI from a page.
6. **Mocks and tests:** `mocks/handlers/SuperadminPlansPricingCatalogMockHandlers.ts` currently exports an empty array; implement exact approved MSW handlers in test scope, never seed production. Update `tests/SuperadminPlansPricingCatalogPreviewOnlyApiContract.test.ts` (currently asserts missing contract and local-only save) to retain fail-closed tests for unconfigured host and add approved transport tests. Update `tests/SuperadminPlansPricingCatalogPlanSchema.test.ts`, `tests/SuperadminPlansPricingCatalogQueryKeys.test.ts`, `tests/SuperadminPlansPricingCatalogAsyncStateContract.test.ts`, `tests/SuperadminSaaSPlansCatalogFullCapabilities.test.ts`, scenario catalogs and harness to assert approved schemas, 401/403/404/409/429/500/503 as applicable, timeout, no write on denial, duplicate retry, stale revision, field validation, multi-page summary, exact currency/storage conversions and null/false/zero. Mock responses are not production proof.
7. **Owner-controlled change:** provide commit/PR on the existing review branch containing canonical frontend contract revision and coordinated backend mirror, with actual contract source evidence for permission IDs (read/create/update or equivalent approved mapping), host transport and configured currency policy. Do not include secret tokens, signing keys or DB credentials. Before enabling the adapter, verify host integration and executable frontend contract tests. Backend repair agent does not author frontend files under Section 2A.

### Remaining hard-stop acceptance criteria
- Product choices: APPROVED; do not request C03/C04/C05/C07/C08 or active owner approval again.
- Canonical frontend contract still has `BLOCKED_BY_SUPPLIED_SCOPE`, API adapter `networkCallsEnabled:false`, endpoint registry empty, MSW handler list empty as of 0d6f14e655612643576dae9f4de1b715465c3467. Frontend owner revision, exact public aggregate envelope, verified permission/host mapping and currency configuration remain absent. Static agreement requires source evidence; live services alone are not a source-repair blocker.
- Role-wide lightweight ownership map is inventoried; active catalog owner approved. Unrelated owner authority/classification exceptions remain documented; no competing DDL or invented owner approval.
- Stage 1 formal gate is not silently certified; historical out-of-order repairs retained with their prior limited evidence. Rule 67 mutual freeze remains NOT_VERIFIED. Once applicable gate evidence is actually supplied, run Stage 2 and publish one consolidated RBG plan; no repeated product approvals or inter-RBG pauses.
- No frontend writes, new business implementation, migration execution or runtime tests in this handoff. No next module.
