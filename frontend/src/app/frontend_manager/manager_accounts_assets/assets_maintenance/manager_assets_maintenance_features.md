---
feature: "manager_assets_maintenance"
owner_role: "manager"
module_version: 2.1
api_contract_source: "backend/src/backend-manager/manager-modules/manager-assets/assets-maintenance"
last_verified_date: "2026-12-21"
last_verified_commit: "source-verified-live-runtime-waived"
documentation_status: "current"
portability_score: "SOURCE_VERIFIED (Vitest + standalone tsc passed; live runtime waived by user)"
---
# manager_assets_maintenance — Feature Contract

## 1. Scope and Non-Scope
Terminal submodule owning **Asset Maintenance** at `/frontend_manager/manager_accounts_assets/assets_maintenance`. Backend is read-only and verified directly against `ManagerAssetsMaintenanceQueryController` and `ManagerAssetsMaintenanceCommandController`.

## 2. Screen Inventory
- Canonical route: `/frontend_manager/manager_accounts_assets/assets_maintenance` (`page.tsx` → `ManagerAssetsMaintenanceMain.tsx` → `ManagerAssetsMaintenancePage.tsx`).
- Views & dialogs: Header (Print, Refresh, Local CSV, Server CSV, Log Maintenance Request), KPIs + status resolution progress bar, Status/Priority/Type/Search Toolbar, Responsive Table (desktop table + mobile card-stack), Add Maintenance Modal (RHF v7 + Zod + `SearchableCombobox` + Auto-Expense card), Confirm Status Transition Modal, Details Modal, Delete Confirmation Dialog, Section Error Boundaries, Empty State, Loading Skeleton, Route Error Boundary, Not Found.

## 3. Navigation Contract
- `config/manager_assets_maintenance.url_config.ts` exports strictly `MANAGER_ASSETS_MAINTENANCE_ROUTES` and `MANAGER_ASSETS_MAINTENANCE_API` (`as const`).
- Filter state syncs to URL query params (`status`, `priority`, `type`, `q`).

## 4. API Contract (1:1 Backend Owner Verified)
Controller prefix: `api/v1/manager/assets/maintenance` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`).
- `GET /api/v1/manager/assets/maintenance` (`branchId?`, `status?`, `page?`, `limit<=100`) — `fetchManagerAssetsMaintenance`
- `GET /api/v1/manager/assets/maintenance/asset-options` (`branchId?`) — `fetchManagerMaintenanceAssets`
- `GET /api/v1/manager/assets/maintenance/export-csv` (`branchId?`) — `exportManagerAssetsMaintenanceReport`
- `POST /api/v1/manager/assets/maintenance` (`Idempotency-Key`, `CreateManagerAssetMaintenanceDto`) — `createManagerAssetsMaintenanceOrder`
- `PATCH /api/v1/manager/assets/maintenance/:id/status` (`ParseUUIDPipe('4')`, `Idempotency-Key`, `UpdateManagerAssetMaintenanceStatusDto`) — `updateManagerAssetsMaintenanceStatus`
- `DELETE /api/v1/manager/assets/maintenance/:id` (`ParseUUIDPipe('4')`) — `deleteManagerAssetsMaintenanceOrder`

## 5. Query Key Registry
- `api/manager_assets_maintenance.query_keys.ts` provides `scopedAll`, `scopedList`, and `scopedAssets` keyed by `{ tenantId, branchId, userId }`, retaining legacy `list`/`assets`.

## 6. Mutation Inventory
- `createManagerAssetsMaintenanceOrder` (POST + UUIDv4 `Idempotency-Key`, retry-safe ref, no optimistic write).
- `updateManagerAssetsMaintenanceStatus` (PATCH + UUIDv4 `Idempotency-Key`, confirmed via `ConfirmModal`).
- `deleteManagerAssetsMaintenanceOrder` (DELETE + UUIDv4 `Idempotency-Key`, confirmed via `DeleteDialog`).
- `exportManagerAssetsMaintenanceReport` (server CSV download with sanitized filename).

## 7. Permissions and Role Rules
- Backend enforces `JwtAuthGuard`, `RolesGuard`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`. Live enforcement is `BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND`.

## 8. State Ownership
- Server state: TanStack Query v5 (`isPending`, session-scoped keys, no cross-tenant `placeholderData`).
- Transient UI state: URL-synced filters (`useManagerAssetsMaintenanceFilters`) + 300ms debounce (`useManagerAssetsMaintenanceDebounce`).

## 9. Offline and Reconnect Behavior
- Errors render localized alert banners with Retry; no mock/demo fallback data on failure.

## 10. Security and PII Rules
- CSV formula injection escape fixed (`"'=..."` inside quotes).
- Fake `'Internal Maintenance Staff'`, `'Asset'`, `'Equipment'`, `'Main Hall'`, `'Operational'` defaults removed.
- Raw `err.message`/stack traces never leaked (`resolveMaintenanceErrorMessage`).

## 11. Accessibility Requirements
- `useManagerAssetsMaintenanceDialogA11y` (Tab trap, Escape, focus restore) + `useModalScrollLock` on all 4 dialogs.
- `min-h-11` (44px) touch targets, `size={18} strokeWidth={2}` icons, `aria-pressed` pills, `aria-sort` headers, `role="status"` empty state, `role="alert"` error banners.

## 12. Background Tasks
- None (only 300ms debounce timeout with cleanup).

## 13. Feature Flags
- None required.

## 14. Cache Invalidation
- All mutations invalidate `MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.scopedAll(sessionScope)` after server confirmation.

## 15. Migration and Rollback
- Single cohesive submodule under `manager_accounts_assets/assets_maintenance/`. No backend changes.

## 16. Test Coverage Map
- `ManagerAssetsMaintenanceApiContract.test.ts`, `ManagerAssetsMaintenanceHelpers.test.ts`, `ManagerAssetsMaintenancePage.test.tsx`, `ManagerAssetsMaintenanceAutoExpense.test.tsx`, `ManagerAssetsMaintenanceConfirmModal.test.tsx`, `ManagerAssetsMaintenanceFormatting.test.ts`, `ManagerAssetsMaintenanceQueryKeys.test.ts`, `ManagerAssetsMaintenanceSchema.test.ts`, `ManagerAccountsRouteQueryPropagation.test.ts`.

## 17. Architecture Exceptions
- Frontend keeps `assets_maintenance/` inside `manager_accounts_assets/` while backend separates `manager-assets/assets-maintenance/` (flagged outside single-submodule scope).
- `http-status-codes` package absent in host; named `MANAGER_MAINTENANCE_HTTP_STATUS` constants used.

## 18. Known Contract Gaps
- Live browser E2E/visual checks waived by user (`DEFERRED_TO_HOST_RUNTIME`).
- Host `src/lib/api.ts` transport gaps logged read-only.

## 19. 5-Gate Architecture Sizing Review
- (a) Independent route: PASS. (b) Independent state/lifecycle: PASS. (c) Cohesive single asset-maintenance workflow: PASS. (d) Standalone testable via Harness + `host-stubs.d.ts`: PASS. (e) 1:1 backend ownership (`manager-assets/assets-maintenance`): PASS.

## 20. Standalone Run, Mock & Test Harness
- `mocks/scenarios/manager_assets_maintenance.scenarios.ts` provides `ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401`.
- `tests/harness/ManagerAssetsMaintenanceHarness.tsx` supports `locale="en" | "hi"`.
- Run: `npx vitest run "src/app/frontend_manager/manager_accounts_assets/assets_maintenance/tests"`.

## 21. Module Portability & Host Integration Guide
- Import prefix: `@/app/frontend_manager/manager_accounts_assets/assets_maintenance/`.
- Approved host contracts (`contracts/host-stubs.d.ts`): `@/lib/api`, `@/lib/auth`, `@/lib/logger`, `@/lib/display_value`, `@/lib/useModalScrollLock`, `@/lib/errorMonitoring`, `@/components/ui/combobox/SearchableCombobox` (7/7 limit).
- Locale namespace: `manager.manager_assets_maintenance` (synced into `src/lib/locales/manager_merged_{en,hi}.json`).

## 22. Deliverables & Version History
- v2.1 (2026-12-21): Deleted standalone `ManagerAssetsMaintenanceStyles.css` and migrated all `mm-*` classes across 7 components to Tailwind semantic tokens; aligned `ISSUE_MAX` from `500` to `255` (matching BE DTO & live PG `varchar(255)`); fixed `getCurrentUser('manager')` and removed `branchId ?? libraryId` fallback; fingerprinted `createKeyRef` (payload) and `statusKeyRef` (`id + status`); mapped all `ASSETS.MAINTENANCE.*` & `IDEMPOTENCY.*` error codes with EN/HI parity (`318=318`); surfaced asset-options error/retry inside `AddModal` and non-blocking main error banner; switched local CSV filename & `AddModal` default dates to local calendar date.
- v2 (2026-12-19): Fixed `error.tsx` singular namespace crash, fixed undefined `--color-on-*` CSS vars & `rgba()` glows, fixed CSV formula-escape bug, fixed `ApiResponseError` catch & `host-stubs.d.ts` 1:1 parity, removed `ManagerLoader` import, split `useData`+`useMutations` (≤150L), added DTO-aligned limits (`issue<=500`, `vendor<=120`), dirty-exit guard, focus trap/restore + scroll lock on all 4 dialogs, server CSV export, URL filter sync + 300ms debounce, mobile card-stack table, full EN/HI i18n parity, and regression tests.
