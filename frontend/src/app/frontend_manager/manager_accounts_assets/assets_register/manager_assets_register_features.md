---
feature: "manager_assets_register"
owner_role: "manager"
module_version: 2.1
api_contract_source: "backend/src/backend-manager/manager-modules/manager-assets/assets-register"
last_verified_date: "2026-12-21"
last_verified_commit: "local-audit-unit-5"
documentation_status: "current"
portability_score: "STANDALONE_TSC_AND_VITEST_VERIFIED"
---
# manager_assets_register — Feature Contract

## 1. Scope and Non-Scope

Canonical route: `/frontend_manager/manager_accounts_assets/assets_register`.
Terminal owner for branch physical assets CRUD (list, create, status toggle, delete), details/barcode tag preview, print, client CSV export, and server CSV export.
Non-scope: backend source modifications (read-only), sibling submodule imports, domain folder relocation (read-only note: frontend keeps `assets_register/` under `manager_accounts_assets/` while backend groups `manager-assets/`).

## 2. Screen Inventory

- Primary route: `/frontend_manager/manager_accounts_assets/assets_register` (`page.tsx` → `ManagerAssetsRegisterMain` → `ManagerAssetsRegisterPage`).
- Sections: `Header` (Print, Client CSV, Server CSV, Add Asset), `Kpis` (4 KPI cards + health progress bar), `Toolbar` (4 status tabs, 300ms debounced search, category filter, reset), `Table` (desktop sticky `thead z-10` + mobile `md:hidden` card stack + sorting + pagination).
- Dialogs: `AddModal` (RHF + Zod, DTO limits, optional vendor/serial/notes, dirty-exit guard), `ConfirmModal` (`alertdialog`), `DetailsModal` (barcode preview, print tag, maintenance handoff), `DeleteDialog` (`alertdialog`, pending lock).

## 3. Navigation Contract

- URL config: `config/manager_assets_register.url_config.ts` exporting only `MANAGER_ASSETS_REGISTER_ROUTES` and `MANAGER_ASSETS_REGISTER_API` as `const`.
- `page.tsx` passes query params (`view`, `id`, `name`, `phone`, `smartId`) cleanly to `ManagerAssetsRegisterMain`.

## 4. API Contract

Controller prefix: `api/v1/manager/assets/register` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):
- `GET /api/v1/manager/assets/register` (`branchId?`, `status?`, `format?`, `page?`, `limit<=100`)
- `GET /api/v1/manager/assets/register/export-csv` → `{ filename, csv, count }`
- `POST /api/v1/manager/assets/register` (`Idempotency-Key` UUIDv4 required; `CreateManagerAssetDto`: `name<=150`, `category<=100`, `locationWithinBranch<=150`, `purchaseDate?`, `purchaseCostMinor 0..1000000000`, `vendorName?<=120`, `serialNumber?<=100`, `notes?<=500`)
- `PATCH /api/v1/manager/assets/register/:id` (`ParseUUIDPipe('4')`, `Idempotency-Key` UUIDv4 required; `UpdateManagerAssetDto`: `name?<=150`, `locationWithinBranch?<=150`, `status?<=32`, `notes?<=500`)
- `DELETE /api/v1/manager/assets/register/:id` (`ParseUUIDPipe('4')`) → `{ id, deleted }`

## 5. Query Key Registry

`api/manager_assets_register.query_keys.ts` exports `all`, legacy `list(libraryId)`, `scopedAll(scope)`, and `scopedList(scope)` scoped by `{ tenantId, branchId, userId }` from `getCurrentUser('manager')`.

## 6. Mutation Inventory

- `createManagerAsset` (`POST /`, pure UUIDv4 `Idempotency-Key` retained on retry, cleared on success)
- `updateManagerAssetStatus` (`PATCH /:id`, pure UUIDv4 `Idempotency-Key` scoped by `{ id, key }` ref)
- `deleteManagerAsset` (`DELETE /:id`, pure UUIDv4 `Idempotency-Key` scoped by `{ id, key }` ref)
- `exportManagerAssetsRegisterReport` (`GET /export-csv`, safe filename sanitization + BOM CSV download)

## 7. Permissions and Role Rules

Server enforces `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)` and `@ManagerTenantId()`. Frontend renders safe localized messages for 401/403 without leaking raw server strings.

## 8. State Ownership

- Server data: TanStack Query v5 (`useManagerAssetsRegisterData` + `useManagerAssetsRegisterMutations`). No `placeholderData: keepPreviousData` cross-tenant leak.
- Transient UI/URL filters: `useManagerAssetsRegisterFilters` synced to URL query parameters + `useManagerAssetsRegisterDebounce` (300ms).

## 9. Offline and Reconnect Behavior

On network/timeout failure, safe localized error banner with Retry action is displayed; no fake/mock rows are injected into production state.

## 10. Security and PII Rules

- No raw `error.message` / stack traces in UI or toasts.
- CSV export neutralizes formula injection (`'=...`) inside quotes and sanitizes server filenames.
- Pure UUIDv4 `Idempotency-Key` header on writes.
- Host note (read-only): `src/lib/api.ts` omits `credentials: 'include'`, `X-CSRF-Token`, and automatic `Accept-Language`.

## 11. Accessibility Requirements

- All dialogs use `role="dialog"` or `role="alertdialog"`, `aria-modal="true"`, `useModalScrollLock`, Tab focus trap, Escape handling, and focus restoration.
- 44×44px (`min-h-11`) touch targets on interactive controls.
- Status badges combine icon + text label (never color alone).

## 12. Background Tasks

None. Synchronous user-triggered requests and mutations only.

## 13. Localization Contract

- Dedicated namespace: `manager.manager_assets_register` (`ui` + `errors`).
- Files: `locales/manager_assets_register_domain_{en,hi}.json` synced to `src/lib/locales/manager_merged_{en,hi}.json` with 100% EN/HI key parity (`ui=136`, `errors=14`).

## 14. Error Boundaries and Recovery

- Route `error.tsx` uses `manager.manager_assets_register.errors`, logs via `@/lib/logger`, reports via `@/lib/errorMonitoring`.
- Section-level `ManagerAssetsRegisterSectionErrorBoundary` isolates KPIs, Toolbar, and Table.
- `not-found.tsx` uses `getTranslations('manager.manager_assets_register.ui')`.

## 15. Performance and Responsive Design

- 300ms search debounce.
- Mobile card-stack (`md:hidden`) and desktop sticky-header table (`hidden md:block`).
- No `ManagerLoader` imports; uses lightweight Lucide `Loader2`.

## 16. Theme and Token Contract

All styling consumes host semantic CSS variables (`--color-text-on-*`, `--shadow-card`, `--color-primary`, etc.) and semantic Tailwind classes (`bg-overlay`, `shadow-dialog`, `ring-border-focus`, `text-danger-text`, `bg-primary-subtle`). Zero hardcoded hex or `rgba()`.

## 17. Test Coverage

- Unit/contract tests: `ApiContract`, `AssetFormSchema`, `ConfirmModal` (EN+HI+pending), `DemoRepository`, `Formatting`, `QueryKeys`, `Helpers` (CSV formula + error keys), `Page` (EN/HI, empty, safe 500 error, pure UUIDv4 `Idempotency-Key` regression).
- Canonical 5 scenarios in `mocks/scenarios/manager_assets_register.scenarios.ts`.

## 18. Known Verified Gaps / Read-Only Notes

- Live backend/browser runtime verification waived by user (`DEFERRED_TO_HOST_RUNTIME`).
- Frontend domain folder keeps `assets_register/` inside `manager_accounts_assets/` (backend uses `manager-assets/`).
- `http-status-codes` package not installed in host `package.json`; named constants used locally.

## 19. Change Log (Unit 5 Audit)

- v2.1 (2026-12-21): Deleted standalone `ManagerAssetsRegisterStyles.css` and migrated all `mar-*` classes across 7 components to Tailwind semantic tokens; aligned `NAME_MAX: 120`, `CATEGORY_MAX: 64`, `LOCATION_MAX: 120` (closing BE ADR-001 width drift); fixed `useManagerAssetsRegisterData` to stop falling back `branchId` to `libraryId`; fingerprinted `createKeyRef` (payload) and `statusKeyRef` (`id + status`); fixed empty-register `disposedPct=100%` KPI bug; mapped all `ASSETS.REGISTER.*` & `IDEMPOTENCY.*` error codes; surfaced non-blocking error banner; switched local CSV filename & `AddModal` default `purchaseDate` to local calendar date.
- Fixed P0 `Idempotency-Key` bug (`${targetId}:${uuid}` → pure UUIDv4 via `{ id, key }` ref).
- Fixed wrong `manager.manager_assets` namespace in `error.tsx`, `not-found.tsx`, and locales → dedicated `manager.manager_assets_register`.
- Fixed CSV formula-escape bug, `ApiResponseError` catch, DTO limits, fake defaults, contrast/CSS vars, undefined Tailwind tokens, missing Server CSV export button, missing dialog a11y/scroll lock, missing mobile card-stack, missing dirty-exit/invalid-focus guards.

## 20. Standalone Harness

`tests/harness/ManagerAssetsRegisterHarness.tsx` wraps children with `NextIntlClientProvider` (`locale="en" | "hi"`) and isolated `QueryClientProvider`.

## 21. Portability

`contracts/host-stubs.d.ts` declares exactly 7 approved host infra contracts (`@/lib/apiSchema`, `@/lib/api`, `@/lib/auth`, `@/lib/logger`, `@/lib/display_value`, `@/lib/useModalScrollLock`, `@/lib/errorMonitoring`) with 1:1 host signature parity.

## 22. Deliverables

- Source-verified components, hooks, API client, schemas, types, constants, utils, locales (EN/HI synced to merged bundles), mocks (5 scenarios), tests (8 suites), standalone `tsconfig.u5.json`, and updated doc trio.
