# Admin Communication Notices — Features & Contracts

- **Submodule Path:** `frontend/src/app/frontend_admin/admin_communication/communication_notices`
- **Canonical Route:** `/admin/admin_communication/communication_notices` (`ADMIN_COMMUNICATION_NOTICES_ROUTES.ROOT`)
- **Backend Owners (Read-Only):**
  - `backend/src/backend-admin/admin-modules/admin-communication/communication-notices/notices-controllers/admin-communication-notices-query.controller.ts`
  - `backend/src/backend-admin/admin-modules/admin-communication/communication-notices/notices-controllers/admin-communication-notices-command.controller.ts`
- **API Endpoints (`ADMIN_COMMUNICATION_NOTICES_API`):**
  - `GET /api/v1/admin/communication/notices` (`LIST`)
  - `POST /api/v1/admin/communication/notices` (`CREATE` — `Idempotency-Key: UUIDv4`)
  - `PATCH /api/v1/admin/communication/notices/:id` (`UPDATE` — `Idempotency-Key: UUIDv4`)
  - `POST /api/v1/admin/communication/notices/:id/broadcast` (`BROADCAST` — `Idempotency-Key: UUIDv4`)
  - `DELETE /api/v1/admin/communication/notices/:id` (`DELETE` — `Idempotency-Key: UUIDv4`)
- **Last Verified:** `2026-12-20` (Unit 7 audit & fixes: `StatusCodes`, payload-fingerprinted UUIDv4 idempotency keys, local calendar-date `formatLocalNoticeDateIso` / `getAdminCommunicationNoticeStatus` fixing IST UTC day-shift, cleaned arbitrary TW brackets `max-w-2xl`/`min-w-64`/`max-w-sm`/`max-w-md`, BE `$N::text` TZ param + `l.deleted_at IS NULL` + `AdminNoticePriority.STANDARD` enum).

## Implemented Features
1. **Notice List, KPI Summary & Emergency Banner** (`AdminCommunicationNoticesKpiGrid.tsx`, `AdminCommunicationNoticesEmergencyBanner.tsx`, `AdminCommunicationNoticesColumns.tsx`, `AdminCommunicationNoticesMobileCards.tsx`)
2. **Search & URL Query Sync** (`AdminCommunicationNoticesBranchBar.tsx`) — `300ms` debounced search synced to `?q=`, URL-backed pagination.
3. **Create / Edit / Emergency Broadcast Modal** (`AdminCommunicationNoticeModal.tsx`) — RHF v7 + Zod validation (`AdminCommunicationNoticesSchema.ts`) with `useAdminCommunicationNoticesUnsavedChangesGuard`.
4. **Confirmation Dialogs** (`AdminCommunicationNoticesConfirmDialogs.tsx`) — delete & broadcast confirmation dialogs with `isMutating` double-submit protection.
5. **Resilience & Scope Isolation** — `AdminCommunicationNoticesMain.tsx` (`AdminPrimitiveErrorBoundary`), structural `loading.tsx` skeleton (`role="status"`, `aria-busy="true"`, `sr-only`), `error.tsx`, owned `not-found.tsx`, `role | libraryId | branchId | userId` query scoping with `prevScopeRef`-gated `placeholderData`, and `resolveAdminCommunicationNoticesErrorMessage`.

## Unit 7 Deep Audit Fixes (2026-12-26)
- **BE (`communication-notices`)**: Fixed P0 silent drop of `status` in `insertAdminNotice`/`updateAdminNoticeRow` (`write.repository.ts`), aligned DTO `status` `@MaxLength(24)` with PG `varchar(24)` (`dto.ts`), updated `last_broadcast_at = NOW()` on `touchNoticeForBroadcast`, added PII-free NestJS `Logger` diagnostic in `handleDbError()`, and added BE regression tests.
- **FE (`communication_notices`)**: Localized all remaining hardcoded UI strings in `KpiGrid`, `BranchBar`, `EmergencyBanner`, `ConfirmDialogs`, `Columns`, `MobileCards`, `NoticeModal`, and `Page` (`+49` EN/HI keys additively synced to `admin_merged_{en,hi}.json`), hardened `resolveAdminCommunicationNoticesErrorMessage` for `5xx`/PG keywords, fixed stale `host-stubs.d.ts` `adminBranchContext` & `DataGridProps.locale` declarations, and updated `EmergencyBroadcast.test.tsx` + `Enhancements.test.tsx` to verify real EN/HI strings.
