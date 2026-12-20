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
