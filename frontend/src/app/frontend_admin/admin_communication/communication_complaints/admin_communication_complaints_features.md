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

## Implemented Features
1. **KPI Grid, Status Tabs & Debounced Search** (`AdminCommunicationComplaintsKpiGrid.tsx`, `AdminCommunicationComplaintsBranchBar.tsx`) — `All`, `Open`, `In Progress`, `Resolved`, `300ms` search debounce synced to URL query params.
2. **Complaints Table & Detail/Resolution Modals** (`AdminCommunicationComplaintsTable.tsx`, `AdminCommunicationComplaintDetailModal.tsx`) — view ticket, mark in-progress, resolve with note.
3. **Add Complaint Modal** (`AdminCommunicationComplaintsComplaintAddModal.tsx`) — RHF v7 + Zod (`AdminCommunicationComplaintsSchema.ts`), anonymous submission support, `useAdminCommunicationComplaintsUnsavedChangesGuard`.
4. **Hardened CSV / Excel Exports & Print Report** (`utils/adminCommunicationComplaintsFiles.ts`) — 5-entity HTML escaping + formula-injection neutralization on headers & cells (preserving finite numbers & plain signed decimals), `\t`/`\r` CSV prefix safety, escaped print window (`noopener,noreferrer`, `opener = null`).
5. **Resilience & Scope Isolation** — `AdminCommunicationComplaintsMain.tsx` (`AdminPrimitiveErrorBoundary`), structural `loading.tsx` skeleton (`role="status"`, `aria-busy="true"`, `sr-only`), `error.tsx`, owned `not-found.tsx`, `role | libraryId | branchId | userId` query scoping with `prevScopeRef`-gated `placeholderData`, `isPending` double-submit guards, and `resolveAdminCommunicationComplaintsErrorMessage`.
