# Manager assets-register Frozen API & Event Contract

Base path: `/api/v1/manager/assets/register` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints

### 1. `GET /api/v1/manager/assets/register`
- **Handler:** `ManagerAssetsRegisterQueryController.listAssets` -> `ManagerAssetsRegisterService.listAssets()`
- **Headers:** `Authorization: Bearer <jwt>` (Required)
- **Query DTO:** `ManagerAssetsRegisterQueryDto` (`branchId`, `status`, `page`, `limit`, `format=json|rag`)
- **Status aliases mapped to PG `admin_assets_status_enum`:** `ACTIVE -> ACTIVE`, `WORKING|OPERATIONAL -> OPERATIONAL`, `MAINTENANCE|UNDER_MAINTENANCE|NEEDS_REPAIR|UNDER_REPAIR -> UNDER_REPAIR`, `MAINTENANCE_REQUIRED -> MAINTENANCE_REQUIRED`, `RETIRED -> RETIRED`, `DISPOSED -> DISPOSED`
- **Response:** `ApiSuccess<ManagerAssetRegisterDomain[]>` with canonical `PaginationMeta` (`total`, `page`, `limit`, `totalPages`, `hasNextPage`, `hasPrevPage`)
- **RAG mode (`?format=rag`):** Envelope preserved with `format: "rag"` and PII-stripped RAG documents (`libraryId` stripped).

### 2. `GET /api/v1/manager/assets/register/export-csv`
- **Handler:** `ManagerAssetsRegisterQueryController.exportCsv` -> `ManagerAssetsRegisterService.exportCsv()`
- **Headers:** `Authorization: Bearer <jwt>` (Required)
- **Query DTO:** `ManagerAssetsRegisterQueryDto`
- **Response:** `ApiSuccess<{ filename: string; csv: string; count: number }>` (bounded multi-page up to `1000` rows, RFC 4180 formula-safe)
- **RAG mode (`?format=rag`):** Supported with PII stripping.

### 3. `POST /api/v1/manager/assets/register`
- **Handler:** `ManagerAssetsRegisterCommandController.createAsset` -> `ManagerAssetsRegisterService.createAsset()`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required)
- **Body DTO:** `CreateManagerAssetDto` (`branchId?`, `name <= 120`, `category <= 64`, `locationWithinBranch? <= 120`, `purchaseDate?`, `purchaseCostMinor` int `0..1_000_000_000`, `vendorName? <= 120`, `serialNumber? <= 100`, `notes? <= 500`)
- **Behavior:** Verified JWT `branchId` takes precedence (`403` on conflict); verifies `branchBelongsToLibrary` (`404`); defaults `purchaseDate` to tenant business timezone date; sets `status='OPERATIONAL'`, `amc_status='NONE'`, `revision=0`, `asset_code='AST-' + 8 hex`; writes `audit_logs` + `outbox_events` (`ASSETS.REGISTER.CREATED`) atomically.
- **Status:** `201 Created`

### 4. `PATCH /api/v1/manager/assets/register/:id`
- **Handler:** `ManagerAssetsRegisterCommandController.updateAsset` -> `ManagerAssetsRegisterService.updateAsset()`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required)
- **Params:** `id` (`ParseUUIDPipe`)
- **Body DTO:** `UpdateManagerAssetDto` (`name? <= 120`, `locationWithinBranch? <= 120`, `status?`, `notes? <= 500`)
- **Behavior:** `FOR UPDATE` inside tenant/branch scope (`404` if missing), explicit `::public.admin_assets_status_enum` cast, bumps `revision = revision + 1`, writes `audit_logs` + `outbox_events` (`ASSETS.REGISTER.UPDATED`) atomically.
- **Status:** `200 OK`

### 5. `DELETE /api/v1/manager/assets/register/:id`
- **Handler:** `ManagerAssetsRegisterCommandController.deleteAsset` -> `ManagerAssetsRegisterService.deleteAsset()`
- **Headers:** `Authorization: Bearer <jwt>` (Required)
- **Params:** `id` (`ParseUUIDPipe`)
- **Behavior:** Branch-scoped soft-delete (`deleted_at = NOW()`, `revision = revision + 1`), writes `audit_logs` + `outbox_events` (`ASSETS.REGISTER.DELETED`) atomically.
- **Status:** `200 OK`

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `ASSETS.REGISTER.CREATED`
- `ASSETS.REGISTER.UPDATED`
- `ASSETS.REGISTER.DELETED`

## Consumed Events
None.
