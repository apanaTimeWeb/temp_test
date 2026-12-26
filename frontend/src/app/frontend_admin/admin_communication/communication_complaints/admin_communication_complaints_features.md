# Admin Communication Complaints — Features & Contracts

- **Submodule Path:** `frontend/src/app/frontend_admin/admin_communication/communication_complaints`
- **Canonical Route:** `/admin/admin_communication/communication_complaints` (`ADMIN_COMMUNICATION_COMPLAINTS_ROUTES.ROOT`)
- **Backend Owners (Read-Only):**
  - `backend/src/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-controllers/admin-communication-complaints-query.controller.ts`
  - `backend/src/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-controllers/admin-communication-complaints-command.controller.ts`
- **API Endpoints (`ADMIN_COMMUNICATION_COMPLAINTS_API`):**
  - `GET /api/v1/admin/communication/complaints` (`COMPLAINTS`)
  - `POST /api/v1/admin/communication/complaints` (`COMPLAINTS` — `Idempotency-Key: UUIDv4`)
  - `PATCH /api/v1/admin/communication/complaints/:id/status` (`STATUS` — `Idempotency-Key: UUIDv4`)
- **Last Verified:** `2026-12-20` (Unit 6 audit & fixes: mapped `priority` & `category` from BE response to UI/exports, payload-fingerprinted UUIDv4 idempotency keys, removed spoofable `resolvedBy` client param type, `StatusCodes`, deleted barrel `adminCommunicationComplaintsExports.ts`, cleaned arbitrary TW brackets `min-w-60`/`max-w-lg`/`min-h-72`, BE `$N::text` timezone param + `l.deleted_at IS NULL` + `AdminComplaintPriority`/`AdminComplaintStatus` enums).

## Implemented Features
1. **KPI Grid, Status Tabs & Debounced Search** (`AdminCommunicationComplaintsKpiGrid.tsx`, `AdminCommunicationComplaintsBranchBar.tsx`) — `All`, `Open`, `In Progress`, `Resolved`, `300ms` search debounce synced to URL query params.
2. **Complaints Table & Detail/Resolution Modals** (`AdminCommunicationComplaintsTable.tsx`, `AdminCommunicationComplaintDetailModal.tsx`) — view ticket, mark in-progress, resolve with note.
3. **Add Complaint Modal** (`AdminCommunicationComplaintsComplaintAddModal.tsx`) — RHF v7 + Zod (`AdminCommunicationComplaintsSchema.ts`), anonymous submission support, `useAdminCommunicationComplaintsUnsavedChangesGuard`.
4. **Hardened CSV / Excel Exports & Print Report** (`utils/adminCommunicationComplaintsFiles.ts`) — 5-entity HTML escaping + formula-injection neutralization on headers & cells (preserving finite numbers & plain signed decimals), `\t`/`\r` CSV prefix safety, escaped print window (`noopener,noreferrer`, `opener = null`).
5. **Resilience & Scope Isolation** — `AdminCommunicationComplaintsMain.tsx` (`AdminPrimitiveErrorBoundary`), structural `loading.tsx` skeleton (`role="status"`, `aria-busy="true"`, `sr-only`), `error.tsx`, owned `not-found.tsx`, `role | libraryId | branchId | userId` query scoping with `prevScopeRef`-gated `placeholderData`, `isPending` double-submit guards, and `resolveAdminCommunicationComplaintsErrorMessage`.

## Unit 6 Re-Open Fixes (2026-12-20)
- **FE (`utils/adminCommunicationComplaintsFiles.ts`)**: Added `toLocalCalendarIsoDate(date: Date = new Date())` and replaced both UTC `new Date().toISOString().slice(0, 10)` CSV/Excel export filenames so filenames match the user's local calendar day.
- **BE (`communication-complaints`)**: Added `ParseUUIDPipe` on `PATCH :id/status`; added `ADMIN_COMMUNICATION_COMPLAINTS_OUTBOX_SCHEMA_VERSION = 1 as const` and parameterized `outbox_events.schema_version` as `$6::int`; updated `communication-complaints-backend-feature.md` (`1.3.0`) and `AI_REPAIR_SCOPE.md` noting `COMMUNICATION.COMPLAINT.*` registered at `src/core/event-registry.constants.ts:206-207` and durable PG `IdempotencyInterceptor`.
- **Open Host / Shared Gates (`⚠️`)**: Ports `3000`/`4000` down (live browser/Playwright/E2E pending), `REDIS_ENABLED=false` (BullMQ outbox relay pending), `00.04` fresh disposable DB migration replay blocked by unrelated migration `#253 AdminCommunicationWhatsappTemplatesSeedStarter1796600000152`, and FE `npm audit` reports 4 breaking-major vulns.
- **Unit 6 Deep Audit Fixes (2026-12-26)**: Verified `IDX_adm_comp_gym_status` already live as partial index (`WHERE deleted_at IS NULL`) and `COMMUNICATION.COMPLAINT.*` registered at `src/core/event-registry.constants.ts:216-217`; added PII-free NestJS `Logger` diagnostic in `handleDbError()` + cross-branch `memberId` rejection test; switched `branchFiltered` in `Page.tsx` to prefer `branchId`; localized all remaining hardcoded UI strings in `BranchBar`, `Table`, `ActionButtons`, and `DetailModal` (with `min-h-11` + `focus-visible:ring-2` on Copy Text & `ADMIN_COMMUNICATION_COMPLAINT_STATUS.RESOLVED` constant) additively synced to `admin_merged_{en,hi}.json`; hardened `resolveAdminCommunicationComplaintsErrorMessage` for `5xx` & PG patterns; fixed stale `host-stubs.d.ts` `adminBranchContext` stub declarations.
