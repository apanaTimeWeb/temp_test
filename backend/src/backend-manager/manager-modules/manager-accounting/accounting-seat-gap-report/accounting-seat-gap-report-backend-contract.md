# Manager accounting-seat-gap-report Frozen API & Event Contract

Base path: `/api/v1/manager/accounts/seat-gap-report` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints

### 1. `GET /api/v1/manager/accounts/seat-gap-report`
- **Handler**: `ManagerAccountingSeatGapReportQueryController.getReport`
- **Query (`ManagerSeatGapReportQueryDto`)**: `page?` (1..100000), `limit?` (1..100), `branchId?` (forbidden if conflicting with JWT `branchId`), `format?` (`json` | `rag`)
- **Response**: `ApiSuccess<ManagerSeatGapReportRowDomain[]>` with canonical `PaginationMeta` (`totalPages: 0` when `total === 0`). All revenue fields computed via `BigInt` minor units.

### 2. `GET /api/v1/manager/accounts/seat-gap-report/matching-leads`
- **Handler**: `ManagerAccountingSeatGapReportQueryController.listMatchingLeads`
- **Query (`ManagerSeatGapReportQueryDto`)**: `page?`, `limit?`, `branchId?`, `format?` (`json` | `rag`)
- **Response**: `ApiSuccess<ManagerSeatGapLeadItem[]>` with canonical `PaginationMeta`. `?format=rag` strips `phone` and `libraryId`.

### 3. `GET /api/v1/manager/accounts/seat-gap-report/export-csv`
- **Handler**: `ManagerAccountingSeatGapReportQueryController.exportCsv`
- **Query (`ManagerSeatGapReportQueryDto`)**: `branchId?`, `format?` (`json` | `rag`)
- **Response**: `ApiSuccess<{ filename, csv, count }>` (RFC 4180 formula-safe CSV, bounded up to 1000 rows).

### 4. `PATCH /api/v1/manager/accounts/seat-gap-report/:id/status`
- **Handler**: `ManagerAccountingSeatGapReportCommandController.updateStatus`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (required)
- **Path Param**: `id` (UUID of shift or seat)
- **Body (`UpdateManagerSeatGapStatusDto`)**: `status` (`'vacant' | 'maintenance'`)
- **Response (`200 OK`)**: `ApiSuccess<{ id: string, status: 'vacant' | 'maintenance' }>`
- **Errors**: `400`, `401`, `403`, `404`, `409` (`ACCOUNTING.SEAT_GAP.SEAT_OCCUPIED` when attempting to toggle an `OCCUPIED` or `EXPIRING` seat), `503`.

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `ADMIN.SEATS_MATRIX.SHIFT_UPDATED` (v1) — Transactional `public.outbox_events`
- `ADMIN.SEATS_MATRIX.STATUS_UPDATED` (v1) — Transactional `public.outbox_events`

## Consumed Events
None.
