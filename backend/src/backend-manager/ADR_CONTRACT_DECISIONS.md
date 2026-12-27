# Backend Manager — Approved Contract & Product Decisions (ADR-B8)

Date: 2026-12-21
Scope: `backend/src/backend-manager/`

These choices are explicitly preserved to keep existing Frontend (`frontend_manager`) contracts working without silent breaking changes:

## 1. `seats-matrix` — `GET /api/v1/manager/seats/matrix/candidates` (`phone`)
- **Decision:** Keep `phone` on the authenticated manager JSON response.
- **Reason:** Required by `frontend_manager/manager_seats_shifts_lockers/seats_matrix` UI for candidate contact during seat allocation.
- **Safeguard:** Stripped from `?format=rag` projections, audit logs, and outbox payloads.

## 2. `seats-matrix` — `GET /api/v1/manager/seats/matrix` (`student` + `studentName`)
- **Decision:** Emit both `student` (legacy compatibility) and `studentName` (read by `manager_seats_matrix.api.ts`).
- **Safeguard:** Both keys are stripped from `?format=rag` projections.

## 3. `settings-branch-info` — `wifiPassword` *(Updated `2026-12-27`)*
- **Decision:** Default `GET` and `PATCH /api/v1/manager/settings/branch-info` return **`wifiPassword: null`** + `hasWifiPassword: boolean`. Plaintext Wi-Fi password is served strictly via dedicated `GET /api/v1/manager/settings/branch-info/wifi-credentials` (`Cache-Control: no-store`, `Pragma: no-cache`).
- **Safeguard:** Redacted from `public.audit_logs` (only `wifiPasswordChanged: boolean` stored), redacted from `public.outbox_events`, and stripped from `?format=rag`.

## 4. `accounting-expenses` — `APPROVED` Expense Delete Guard *(Updated `2026-12-27`)*
- **Decision:** Manager soft-delete (`DELETE /api/v1/manager/accounts/expenses/:id`) is allowed **ONLY** for `PENDING_APPROVAL` expenses (`FOR UPDATE`). Deleting `APPROVED` or `REJECTED` expenses returns **`409 Conflict`**, and a non-creator non-admin attempting to delete another user's `PENDING_APPROVAL` expense returns **`403 Forbidden`**.
- **Note:** Reversal-only ledger adjustments for `APPROVED` expenses remain an Admin accounting workflow.

## 5. `manager-core` — `manager_idempotency_keys` Ownership Exception
- **Decision:** `1796600000029-ManagerCoreIdempotency-CreateTable.ts` lives in `manager-core/manager-migrations/` as framework infrastructure DDL (mirroring `core/idempotency`).
- **Note:** Per Rule 2, no business `.entity.ts` file is placed in `manager-core/`; therefore `manager_idempotency_keys` is intentionally excluded from `implementedOwnershipOverlay` business entity entries.
