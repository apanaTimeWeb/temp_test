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

## Implemented Features
1. **KPI Summary Cards** (`AdminAssetsRegisterKpis.tsx`) — total assets, CapEx value, active AMC, warranty expiring soon / maintenance required.
2. **Tabs, Filters & Debounced Search** (`AdminAssetsRegisterPage.tsx`, `useAdminAssetsRegisterState.ts`) — `ALL`, `WARRANTY_ALERT`, `ACTIVE_AMC`, `NEEDS_SERVICE`, category/branch filters, `300ms` search debounce synced to URL query params.
3. **Register Table & Empty State** (`AdminAssetsRegisterTable.tsx`, `AdminAssetsRegisterEmptyState.tsx`) — paginated table with detail & AMC actions.
4. **Add Asset & AMC Contract Modals** (`AdminAssetsRegisterAddModal.tsx`, `AdminAssetsRegisterAddFormFields.tsx`, `AdminAssetsRegisterAmcModal.tsx`) — Zod validation, per-intent `Idempotency-Key`, and `isPending` double-submit guards.
5. **Asset Detail Modal, Print Card & WhatsApp Share** (`AdminAssetsRegisterDetailModal.tsx`, `utils/adminAssetsRegisterPrintCard.ts`) — escaped print window (`noopener,noreferrer`, `opener = null`).
6. **Hardened CSV / Excel Exports** (`utils/adminAssetsRegisterSpreadsheet.ts`) — 5-entity HTML escaping + formula-injection neutralization on headers & cells (preserving finite numbers & plain signed decimals).
7. **Resilience & Scope Isolation** — `AdminAssetsRegisterMain.tsx` (`AdminPrimitiveErrorBoundary`), structural `loading.tsx` skeleton (`role="status"`, `aria-busy="true"`, `sr-only`), formatted `error.tsx`, owned `not-found.tsx`, `role | libraryId | branchId | userId` query scoping with `prevListScopeRef`/`prevKpisScopeRef`-gated `placeholderData`, and `resolveAdminAssetsRegisterErrorMessage`.
