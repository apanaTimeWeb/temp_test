# Admin Assets Register — Features & Contracts

- **Submodule Path:** `frontend/src/app/frontend_admin/admin_assets/assets_register`
- **Canonical Route:** `/admin/admin_assets/assets_register` (`ADMIN_ASSETS_REGISTER_ROUTES.root`)
- **Backend Owners (Read-Only):**
  - `backend/src/backend-admin/admin-modules/admin-assets/assets-register/register-controllers/admin-assets-register-query.controller.ts`
  - `backend/src/backend-admin/admin-modules/admin-assets/assets-register/register-controllers/admin-assets-register-command.controller.ts`
- **API Endpoints (`ADMIN_ASSETS_REGISTER_API`):**
  - `GET /api/v1/admin/assets` (`list`)
  - `GET /api/v1/admin/assets/kpis` (`kpis`)
  - `GET /api/v1/admin/assets/:id` (`detail`)
  - `POST /api/v1/admin/assets` (`create` — `Idempotency-Key: UUIDv4`)
  - `PATCH /api/v1/admin/assets/:id/amc` (`updateAmc` — `Idempotency-Key: UUIDv4`)
  - *(Note: backend also exposes `PATCH /api/v1/admin/assets/:id` and `DELETE /api/v1/admin/assets/:id`.)*
- **Last Verified:** `2026-12-20` (Unit 5 audit & fixes: `StatusCodes`, branch-scoped `fetchAdminAssetsKpis(branchId)`, removed `warrantyExpiringSoonCount ?? maintenanceRequiredCount` conflation, server `kpis` wired to `AdminAssetsRegisterKpis`, payload-fingerprinted UUIDv4 idempotency keys, cleared `notes` preservation, deleted barrel `adminAssetsRegisterExports.ts`, cleaned arbitrary TW pixel brackets, localized Add/AMC validation & pending labels, local purchase date default, stale E2E route fix).

## Implemented Features
1. **KPI Summary Cards** (`AdminAssetsRegisterKpis.tsx`) — total assets, CapEx value, active AMC, warranty expiring soon / maintenance required.
2. **Tabs, Filters & Debounced Search** (`AdminAssetsRegisterPage.tsx`, `useAdminAssetsRegisterState.ts`) — `ALL`, `WARRANTY_ALERT`, `ACTIVE_AMC`, `NEEDS_SERVICE`, category/branch filters, `300ms` search debounce synced to URL query params.
3. **Register Table & Empty State** (`AdminAssetsRegisterTable.tsx`, `AdminAssetsRegisterEmptyState.tsx`) — paginated table with detail & AMC actions.
4. **Add Asset & AMC Contract Modals** (`AdminAssetsRegisterAddModal.tsx`, `AdminAssetsRegisterAddFormFields.tsx`, `AdminAssetsRegisterAmcModal.tsx`) — Zod validation, per-intent `Idempotency-Key`, and `isPending` double-submit guards.
5. **Asset Detail Modal, Print Card & WhatsApp Share** (`AdminAssetsRegisterDetailModal.tsx`, `utils/adminAssetsRegisterPrintCard.ts`) — escaped print window (`noopener,noreferrer`, `opener = null`).
6. **Hardened CSV / Excel Exports** (`utils/adminAssetsRegisterSpreadsheet.ts`) — 5-entity HTML escaping + formula-injection neutralization on headers & cells (preserving finite numbers & plain signed decimals).
7. **Resilience & Scope Isolation** — `AdminAssetsRegisterMain.tsx` (`AdminPrimitiveErrorBoundary`), structural `loading.tsx` skeleton (`role="status"`, `aria-busy="true"`, `sr-only`), formatted `error.tsx`, owned `not-found.tsx`, `role | libraryId | branchId | userId` query scoping with `prevListScopeRef`/`prevKpisScopeRef`-gated `placeholderData`, and `resolveAdminAssetsRegisterErrorMessage`.

## Unit 5 Re-Open Fixes (2026-12-20)
- **FE (`utils/adminAssetsRegisterSpreadsheet.ts`)**: Added `toLocalCalendarIsoDate(date: Date = new Date())` and replaced both UTC `new Date().toISOString().slice(0, 10)` export filenames (CSV & `.xls`) so filenames match the user's local calendar date.
- **BE (`assets-register`)**: Added `ParseUUIDPipe` on `PATCH :id`, `PATCH :id/amc`, `DELETE :id`, and `GET :id`; added `ADMIN_ASSETS_REGISTER_OUTBOX_SCHEMA_VERSION = 1 as const` and parameterized `outbox_events.schema_version` as `$6::int`; updated `assets-register-backend-feature.md` (`1.3.0`) noting `ASSETS.REGISTER.*` already registered at `src/core/event-registry.constants.ts:202-205`.
- **Open Host / Shared Gates (`⚠️`)**: Ports `3000`/`4000` down (live browser/Playwright/E2E pending), `REDIS_ENABLED=false` (BullMQ outbox relay pending), `00.04` fresh disposable DB replay blocked by unrelated migration `#253 AdminCommunicationWhatsappTemplatesSeedStarter1796600000152`, `admin_assets_amc_status_enum` retains legacy aliases (`NOT_APPLICABLE` ↔ `NONE` mapped), partial `UQ_adm_assets_gym_code` unique index verified live via migration `1796600000041`, and FE `npm audit` flags 4 breaking-major vulns.
- **Unit 5 Deep Audit Fixes (2026-12-26)**: Fixed BE P0 silent drop of `vendorName`, `vendorContact`, `warrantyExpiryDate`, and `purchaseCostMinor` in `PATCH /api/v1/admin/assets/:id` (`command.service.ts`, `write.repository.ts`, `types.ts`, `contract.md`, spec tests); added cross-field locked-row validation + blank AMC vendor `null` normalization + PII-free `Logger` diagnostic in `handleDbError()`; localized `useAdminAssetsRegisterMutations`, `EditModal` (wired all 4 fields + `min-h-11` + `focus-visible:ring-2`), `DeleteDialog`, `DetailModal`, `AmcModal`, `AddFormFields`, `Table`, and spreadsheet export toasts with exact EN/HI parity synced to `admin_merged_{en,hi}.json`; hardened `resolveAdminAssetsRegisterErrorMessage` for 5xx/PG patterns; fixed `contracts/host-stubs.d.ts` `adminBranchContext` stub path; switched `ml-1.5` to `ms-1.5`; `@/lib/toast` wrapper now used cleanly (no direct `sonner` imports).
