# Manager assets-maintenance Frozen API & Event Contract

Base path: `/api/v1/manager/assets/maintenance` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints

### 1. `GET /api/v1/manager/assets/maintenance`
- **Query (`ManagerAssetsMaintenanceQueryDto`)**: `page?` (1..100000), `limit?` (1..100), `branchId?` (forbidden if conflicting with JWT `branchId`), `status?` (`PENDING`, `OPEN` alias -> `PENDING`, `IN_PROGRESS`, `COMPLETED`), `format?` (`json` | `rag`)
- **Response**: `ApiSuccess<ManagerAssetMaintenanceDomain[]>` with canonical `PaginationMeta` (`totalPages: 0` when `total === 0`).

### 2. `GET /api/v1/manager/assets/maintenance/asset-options`
- **Query**: `branchId?`, `format?`
- **Response**: `ApiSuccess<ManagerAssetOptionItem[]>` (up to 200 branch-scoped active assets).

### 3. `GET /api/v1/manager/assets/maintenance/export-csv`
- **Query**: `branchId?`, `status?`, `format?`
- **Response**: `ApiSuccess<{ filename, csv, count }>` (RFC 4180 formula-safe CSV, bounded up to 1000 rows).

### 4. `POST /api/v1/manager/assets/maintenance`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (required)
- **Body (`CreateManagerAssetMaintenanceDto`)**: `assetId` (UUID), `issue` (sanitized, `<= 255` live PG width), `scheduledDate?` (valid calendar date), `vendorName?` (`<= 160`), `costMinor?` (`0..1000000000`)
- **Response (`201 Created`)**: Ticket created in `PENDING`; target asset transitioned to `UNDER_REPAIR` (`RETIRED`/`DISPOSED` blocked with `409`).

### 5. `PATCH /api/v1/manager/assets/maintenance/:id/status`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (required)
- **Body (`UpdateManagerAssetMaintenanceStatusDto`)**: `status` (`PENDING|OPEN|IN_PROGRESS|COMPLETED`), `costMinor?` (`0..1000000000`)
- **Response (`200 OK`)**: Updates ticket (`COMPLETED` blocked from re-editing with `409`); on `COMPLETED`, restores asset to `OPERATIONAL` + auto-creates `PENDING_APPROVAL` maintenance expense when `costMinor > 0`.

### 6. `DELETE /api/v1/manager/assets/maintenance/:id`
- **Response (`200 OK`)**: `ApiSuccess<{ id: string, deleted: true }>` (branch-scoped soft delete).

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `ASSETS.REGISTER.UPDATED` (v1) — Transactional `public.outbox_events`
- `ACCOUNTING.EXPENSE.CREATED` (v1) — Transactional `public.outbox_events` (when auto-expense created on `COMPLETED`)

## Consumed Events
None.
