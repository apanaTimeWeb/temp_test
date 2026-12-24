---
feature: "superadmin_libraries_overview"
owner_role: "superadmin"
module_version: 2
api_contract_source: "supplied-scope"
last_verified_date: "2026-10-29"
last_verified_commit: "commit-sha-or-host-unavailable"
documentation_status: "current"
portability_score: "NOT_VERIFIED"
---

# libraries_overview — Feature Specification

## Scope and Non-Scope

- Scope: autonomous, directly refreshable route `/superadmin/superadmin_libraries/libraries_overview` owned by `superadmin_libraries/libraries_overview/page.tsx`, rendered by `superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewScreen.tsx` and `superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewPageClient.tsx`.
- Non-scope: sibling sub-modules, host authentication/tenant enforcement, backend behavior not evidenced in the supplied archive, and host-level build/test configuration.

## Screen Inventory

- Screen adapter: `superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewScreen.tsx`.
- Main client component: `superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewPageClient.tsx`.
- Overview Header & Primary CTA: `superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewHeader.tsx`.
- Create Library Account Modal: `superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreateAccountModal.tsx`.
- Step A Form (Organization Details): `superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreateStepOrganization.tsx`.
- Step B Form (Main Admin Account): `superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreateStepAdmin.tsx`.
- Step C Form (Plan & Module Entitlements): `superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreateStepPlanPicker.tsx` (branches are managed in `superadmin_branches/branches_overview`).
- Step D Form (Automated Provisioning & Invitation): `superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreateStepProvisioning.tsx`.
- Route view key: `overview`.

## Navigation Contract

- Public route: `/superadmin/superadmin_libraries/libraries_overview`.
- Expected route marker: `overview`.
- Role route registry: `superadmin_navigation/navigation_shell/config/superadmin_navigation_shell.url_config.ts` (domain route maps); API endpoints remain leaf-owned.
- Module URL contract: `superadmin_libraries/libraries_overview/config/superadmin_libraries_overview.url_config.ts`.
- Legacy `?view=` URLs are mapped by the domain redirect adapter, and non-view query parameters (including `id`) are preserved. Hyphenated public aliases require the host rewrite entries in `INTEGRATION_GUIDE.md` because host routing config is outside this ZIP.

## API Contract

- Module API boundary: `superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api.ts`.
- Status: `BLOCKED_BY_SUPPLIED_SCOPE` while the authoritative request/write contract is outside the supplied scope.
- This module intentionally makes no new network request and invents no endpoint, request/response field, permission, or persistence behavior.

### UI Data Requirements

The inventory below is derived from files in this module. It is not a claim that a backend response exists unless the field is present in a supplied schema or verified API contract.

| Field / key | Source file |
|---|---|
| `branches` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `cellClass` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `cellRenderer` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `className` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `columnDefs` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `defaultColDef` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `domLayout` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `email` | `superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema.ts, superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `field` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `filtered` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewEmptyStateTypes.ts` |
| `flex` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `getRowId` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `gstNumber` | `superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema.ts, superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `headerHeight` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `headerName` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `hide` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `hideFilter` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `id` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `joinedAt` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `lib` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `location` | `superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema.ts, superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `minWidth` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `mode` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `name` | `superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema.ts, superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `nextRenewal` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `onClose` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `onPageChange` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `onRowClick` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `onSave` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `onSuspend` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `owner` | `superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema.ts, superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `pageIndex` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `pagination` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `paginationPageSize` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `paginationPageSizeSelector` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `phone` | `superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema.ts, superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `plan` | `superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema.ts, superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `revenue` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `rowClassRules` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `rowData` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `rowHeight` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `sortable` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `status` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `students` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts` |
| `suppressCellFocus` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `suppressPaginationPanel` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `theme` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `valueFormatter` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `valueGetter` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |
| `width` | `superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewSemanticTableTypes.ts` |

Screen/component evidence:
- `superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewScreen.tsx`
- `superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewPageClient.tsx`

## Query Key Registry

- Registry: `superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.query_keys.ts`.
- Resource identity: `superadmin_libraries_overview`; existing domain resource keys are retained locally where required to preserve cache identity.
- Query keys must remain resource-specific; sibling modules must not import this registry.

## Mutation Inventory

- No verified write method is declared in this module API boundary.
- Write controls must remain disabled/read-only or explicitly preview/unavailable; local state changes must not be presented as durable server success.

## Permissions and Role Rules

- Owner role: Superadmin. Client-side route guards are UX protection only; server authorization is outside the supplied frontend archive.
- Do not infer new permissions or role grants.

## State Ownership

- Local hooks: `superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverview.ts`, `superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverviewSemanticTableState.ts`, `superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverviewUnsavedChangesGuard.ts`, `superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverviewValidationMessage.ts`.
- State, query keys, mocks, and helpers remain owned by this leaf; do not import sibling business code.

## Offline and Reconnect Behavior

- No new offline persistence or background mutation behavior is introduced by this migration.
- Existing preview state is not durable; no write is retried unless an existing API contract explicitly supports it.

## Security and PII Rules

- Do not log secrets or unnecessary PII. Server-side authorization, tenant isolation, and data masking behavior require host/runtime verification.
- No new storage or credential handling was introduced by this module split.

## Accessibility Requirements

- Interactive controls have stable `data-testid` coverage by static scan.
- Component responsibility headers, explicit Switch accessible names, and reduced-motion styles were statically checked.
- Keyboard/focus order, screen-reader behavior, contrast, zoom, and responsive layout require browser verification.

## Background Tasks

- No background task, scheduler, or WebSocket behavior is added by this module split. Any future real-time/background behavior requires a supplied backend contract.

## Feature Flags

- No new feature flag is invented. Preserve only flags found in the supplied source.

## Cache Invalidation

- No verified write contract exists for this module; no new invalidation or optimistic mutation behavior is invented.

## Migration and Rollback

- No database/schema migration is included in this frontend-only artifact.
- Roll back this leaf as a unit; keep public routes and query-view keys stable.

## Test Coverage Map (source inventory; not execution evidence)

| Test file | Verification status |
| --- | --- |
| `tests/SuperadminCanonicalMockScenarioHarness.test.tsx` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewAsyncStateContract.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewCanonicalWorkflowRouteContract.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewCapacityScalingDateFormatter.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewConfirmHookContract.test.tsx` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewDisplayValue.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewFormattingUtilities.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewFormattingUtilitiesCurrencySubunitContract.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewHarness.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewHook.test.tsx` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewLocaleCatalog.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewMockScenarioCatalog.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewPreviewOnlyApiContract.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewQueryKeys.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewRouteBoundaries.test.tsx` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewScaleFixtureTiers.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewSchema.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewSemanticTable.test.tsx` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewSemanticTableStateHook.test.tsx` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewStableRowKey.test.ts` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewUnsavedChangesGuardHook.test.tsx` | Source present; execution not asserted |
| `tests/SuperadminLibrariesOverviewValidationMessageHook.test.tsx` | Source present; execution not asserted |
| `tests/harness/SuperadminLibrariesOverviewHarness.tsx` | Source present; execution not asserted |
| `tests/harness/bootstrap.ts` | Source present; execution not asserted |


Host test execution and browser coverage remain `DEFERRED_TO_HOST_RUNTIME` unless accompanied by actual runner output.
## Architecture Exceptions

- None approved. Small helpers and fixtures are duplicated locally under the WET rule; no sibling business imports are allowed.
- Status-only API boundaries are deliberate contract blockers, not permission to invent endpoints.

### Documented component line-ceiling exceptions (2026-10-30)

The canonical rule allows a documented exception when cohesive logic requires it. The following single-route composition/panel files remain cohesive to their owning workflow; shared primitives, typed contracts, state hooks, fixtures and URL configs remain separately owned. No sibling workflow or API contract is added by these exceptions.

| File | Current lines | Rationale |
|---|---:|---|
| `SuperadminLibrariesOverviewPanel.tsx` | 224 | One cohesive modal/panel layout with its typed inputs and action feedback; it does not own route or backend contract semantics. |

### Submodule size review (2026-10-30)

This leaf has 65 total files, including 60 source files. The count includes the mandatory documentation trio, locale catalogs, host contract stubs, tests/harness, fixtures/scenarios and leaf-owned UI components. The Scope and Non-Scope section defines one named capability for this leaf; no independent second/third workflow or cross-feature business ownership was identified in the source inventory. The canonical sizing rule explicitly says a cohesive workflow is not penalized solely by file count, so no split or feature deletion is justified by count alone.

## Known Contract Gaps

- No verified backend request/response/write contract was supplied for this feature.
- Host `package.json`, lockfile, `tsconfig`, lint/test configuration, and CI are absent from this role archive.

## Rule Compliance Checklist

- PASS — domain root contains only route/lifecycle files, original URL config, and master documentation trio.
- PASS — leaf root contains only the three required documentation files.
- PASS — all 11 canonical web category folders are present and module-prefixed.
- PASS — all source/test filenames follow the role+module prefix rule; URL config and locale filenames use their documented special forms.
- PASS — feature documentation trio exists and all 22 canonical sections are present.
- PASS — UI Data Requirements is nested under API Contract and is source-derived.
- PASS — route-specific screen adapter exists.
- PASS — route-specific PageClient exists.
- PASS — exactly one module-owned URL config exists.
- PASS — exactly one module-owned query-key registry exists under the API category.
- PASS — module-local English locale catalog exists.
- PASS — module-local Hindi locale catalog exists.
- PASS — English/Hindi locale root keys match.
- PASS — module-owned fixture folder contains a fixture file.
- PASS — module-owned handler folder contains a handler file.
- PASS — module-owned scenario folder contains a scenario file.
- PASS — module-owned provider/mock-server harness exists.
- PASS — module-owned test file exists.
- PASS — all local imports resolve in the static resolver.
- PASS — zero sibling business imports found in the static import scan.
- PASS — zero cross-domain business imports found in the static import scan.
- PASS — Route key and marker statically preserved.
- PASS — route dispatcher contains no object-wrapped `id={{id}}` prop expression.
- PASS — interactive controls have stable data-testid values by static JSX scan.
- PASS — component responsibility headers are present at the top of module-owned TSX files.
- PASS — default exported component names match component filenames.
- PASS — TypeScript/TSX file-size ceilings show zero violations.
- PASS — reduced-motion handling is present in every module-owned CSS file (or no CSS file requires it).
- PASS — no hard-coded hex colors found in source styles.
- PASS — no `.toFixed()` calls found in source.
- PASS — no `@ts-ignore` or `@ts-nocheck` directives found.
- PASS — no barrel `index.ts` / `index.tsx` files found.
- PASS — no `console.log` calls found in source.
- PASS — no direct localStorage/sessionStorage/document.cookie use found in TSX components.
- PASS — no hard-coded absolute HTTP URL was found in API request calls.
- PASS — no endpoint/request/response field was invented; source-backed contracts only.
- PASS — unsupported write actions are read-only or explicitly preview/unavailable by source audit.
- N/A — no verified write method exists in this module.
- PASS — query/cache identity remains module-owned; runtime invalidation behavior is not inferred.
- DEFERRED_TO_HOST_RUNTIME — keyboard/focus order, screen-reader output, contrast, zoom, and responsive layout require browser verification.
- DEFERRED_TO_HOST_RUNTIME — test files are present but the host test runner is not included or executed.
- DEFERRED_TO_HOST_RUNTIME — production build, typecheck, lint, and Playwright execution require host tooling.
- DEFERRED_TO_HOST_RUNTIME — public route rewrites must be installed and verified by the host app.
- OUTSIDE_SUPPLIED_SCOPE — server-side authentication/authorization and tenant isolation are not in the frontend ZIP.
- OUTSIDE_SUPPLIED_SCOPE — backend persistence, production idempotency guarantees, and API error semantics require backend contract/runtime evidence.
- DEFERRED_TO_HOST_RUNTIME — runtime PII masking and sensitive-field exposure require review against real data and host rendering.
- PASS — static portability score is 8/8 for the explicitly listed structural criteria; this is not a runtime pass.
- [ ] Rule 0A.2: Autonomous leaf is at the canonical one-level depth under its domain container
- [ ] Rule 1: Production components, hooks, API services, stores, schemas and utilities stay within their hard line ceilings
- [ ] Rule 2: No cross-role business import is present
- [ ] Rule 3: Every owned source filename follows the role/submodule prefix convention
- [ ] Rule 4: JSX uses documented semantic theme tokens and contains no hardcoded color values
- [ ] Rule 5: TanStack Query owns server state and the module-scoped Zustand store owns UI state where applicable
- [ ] Rule 6: Reusable side-effect and stateful logic is extracted into leaf-local hooks
- [ ] Rule 7: Domain types are owned by the canonical types/schemas folders
- [ ] Rule 8: Next.js server/client boundaries and use-client directives are valid
- [ ] Rule 9: Loading, error and not-found route states are implemented and non-generic
- [ ] Rule 11: All owned routes and API endpoints are represented by the leaf URL config
- [ ] Rule 13: Feature documentation reflects the actual source and makes no unsupported backend claims
- [ ] Rule 14: User-facing strings are localized and browser alerts are not used for business flows
- [ ] Rule 15A: Hook/utility/component tests are co-located and source paths resolve
- [ ] Rule 15B: Forms use React Hook Form v7 and Zod where a form exists
- [ ] Rule 15C: State ownership follows the approved server/client state decision
- [ ] Rule 15D: No secret is exposed through public environment variables or client source
- [ ] Rule 15E: Critical error reporting uses only the verified host monitoring adapter
- [ ] Rule 19: Interactive rows and click affordances have the required pointer/keyboard semantics
- [ ] Rule 26: Async action buttons preserve pending/disabled state and stable width
- [ ] Rule 30: Table sort, filter and pagination affordances match the implemented behavior
- [ ] Rule 32: No index.ts barrel or re-export facade exists in the leaf
- [ ] Rule 40: The leaf forbidden-pattern document exists and names concrete boundaries
- [ ] Rule 43: Sensitive values are masked before rendering or exporting where applicable
- [ ] Rule 44: Production code contains no console logging of user or tenant data
- [ ] Rule 48: Entity list surfaces have explicit empty and filtered-empty states where applicable
- [ ] Rule 55: Mapped lists use stable entity keys, not array indexes
- [ ] Rule 64: Responsive layouts support the defined breakpoints and reduced-motion preferences
- [ ] Rule 68: Rendered table column definitions align with header and row data
- [ ] Rule 71: Destructive actions are protected by the leaf confirmation contract
- [ ] Rule 72: API function names follow the canonical operation naming contract
- [ ] Rule 73: Type-only imports use import type where appropriate
- [ ] Rule 74: Security/dependency scan results are recorded rather than presumed
- [ ] Rule 75: MSW handlers and mock scenarios are owned by this leaf
- [ ] Rule 75D: Mock fixtures cover each field and displayed state used by this leaf
- [ ] Rule 76: Security-critical paths are covered by verified human CODEOWNERS mapping or explicitly deferred to host scope
- [ ] Rule 78: Nullable values use displayValue() or another explicitly approved empty-value contract
- [ ] Rule 79: Dirty forms and route-leave actions use the approved unsaved-changes guard
- [ ] Rule 80: Currency is formatted by a leaf-local formatter and raw toFixed() is absent from JSX
- [ ] Rule 81: Pending buttons reserve minimum width to avoid layout shift
- [ ] Rule 82: Toast/message emissions use stable deduplication identifiers
- [ ] Mutation Safety: Every enabled state-changing request uses Idempotency-Key: UUIDv4
- [ ] Debounced Search: Live search requests are debounced by at least 300 ms
- [ ] API Envelope: API responses use the canonical discriminated ApiResponse<T> envelope
- [ ] Contract Integrity: No endpoint, payload field, permission, or write behavior is invented
- [ ] Dialog Accessibility: Confirmation/dialog paths preserve focus, keyboard dismissal and background-state cleanup
- [ ] Localization Parity: All source-referenced English/Hindi keys and value types match across locale pairs
- [ ] Token Provenance: Theme-token inventory entries cite exact local source paths and line numbers
- [ ] Portability Evidence: Standalone compilation, mock tests and host wiring are reported separately
- [ ] Runtime Honesty: Unavailable host checks are marked DEFERRED_TO_HOST_RUNTIME, not passed
## Standalone Run, Mock & Test Harness

**Canonical scenario selector (source audit update):** `tests/harness/SuperadminLibrariesOverviewHarness.tsx` exposes `ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401`, and `FORBIDDEN_403` through the local registry `mocks/scenarios/superadmin_libraries_overview.scenarios.ts`. The selected key is reflected in the isolated harness state and test-visible data attributes. Network-backed error states are deliberately not represented as executable API responses unless a verified module endpoint/auth contract and handler exist.

**Deterministic scale tiers:** `mocks/fixtures/superadmin_libraries_overview.scale-stress-fixtures.ts` provides deterministic 10/100/500 synthetic preview tiers derived from this module's existing local fixture values or static UI options. These are isolated test fixtures; they do not represent production records or establish a backend API contract.



- Module tests: `libraries_overview_tests/`.
- Harness files: `superadmin_libraries/libraries_overview/tests/SuperadminLibrariesOverviewHarness.tsx`, `superadmin_libraries/libraries_overview/tests/SuperadminLibrariesOverviewRouteBoundaries.test.tsx`, `superadmin_libraries/libraries_overview/tests/SuperadminLibrariesOverviewSemanticTable.test.tsx`, `superadmin_libraries/libraries_overview/tests/useSuperadminLibrariesOverview.test.tsx`, `superadmin_libraries/libraries_overview/tests/useSuperadminLibrariesOverviewSemanticTableState.test.tsx`, `superadmin_libraries/libraries_overview/tests/useSuperadminLibrariesOverviewUnsavedChangesGuard.test.tsx`, `superadmin_libraries/libraries_overview/tests/useSuperadminLibrariesOverviewValidationMessage.test.tsx`.
- Fixtures: `libraries_overview_mocks/fixtures/`; handlers: `libraries_overview_mocks/handlers/`; scenarios: `libraries_overview_mocks/scenarios/`.
- No run command is invented because this role archive does not include a package manifest or test-runner config.

## Module Portability & Host Integration Guide

- Copy this leaf as an isolated unit; it has no sibling business imports.
- Configure host alias `@/app/frontend_superadmin` and the preserved Next.js route rewrites.
- Static portability score: 8/8; host build/runtime behavior is not included in this score.


> **Portability evidence status:** `NOT_VERIFIED`. The canonical 8/8 score is not claimed because host package/build/test/runtime evidence is not supplied in this isolated role archive.

## Deliverables & Version History

- **RBG59 source audit:** reviewed `libraries_overview` source coverage and retained the existing contract boundary; static source review only, with host-runtime behavior not asserted.

- **V24:** route-specific autonomous sub-module; module-owned URL/query-key/API boundary, locale pair, mocks, tests, and documentation trio.
- **Verification:** static architecture and syntax checks only; host runtime gates remain deferred.

## RBG 15 — Component Size Exceptions

Static source re-scan (V19, 2026-10-29) found no `.tsx` files in the mapped leaf above the canonical 300-line hard ceiling. No size exceptions are approved. This is a source line-count check only; it does not establish host typecheck, build, test or runtime success.

