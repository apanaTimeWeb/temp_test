# Admin assets-register Frozen API & Event Contract

Base path: `/api/v1/admin/assets` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Canonical Envelope (`ApiSuccess<T>`)
```json
{ "success": true, "statusCode": 200, "message": "ADMIN.ASSETS.*", "requestId": "<uuid>", "data": {} }
```
List routes also return `meta: { total, page, limit, totalPages, hasNextPage, hasPrevPage }`.
Error responses return typed exceptions with `error`, `errorCode`, `messageKey`, `message`, and field-level `validationErrors` where applicable.

## Public HTTP Endpoints (7 Routes)

### 1. `POST /api/v1/admin/assets`
- **Handler:** `AdminAssetsRegisterCommandController.createAsset` -> `AdminAssetsRegisterService.createAsset` -> `AdminAssetsRegisterCommandService.createAsset`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional hint; verified JWT `libraryId` is authoritative)
- **DTO:** `AdminAssetsRegisterCreateDto` (`branchId`, `assetCode` max 40, `name` max 120, `category`, `locationWithinBranch` max 120, `purchaseDate` YYYY-MM-DD, `purchaseCostMinor` non-neg BIGINT string, `currentBookValueMinor?`, `currency?` ISO-4217, `vendorName?` max 120, `vendorContact?` max 64, `warrantyExpiryDate?`, `amcStatus?`, `amcVendorName?` max 120, `amcVendorContact?` max 64, `amcExpiryDate?`, `lastServiceDate?`, `nextScheduledServiceDate?`, `status?`, `serialNumber?` max 120, `notes?` max 1000)
- **Status:** `201 Created` (`ADMIN.ASSETS.CREATED`) | `400` | `401` | `403` | `404` (branch not in library) | `409` (duplicate asset code) | `503`
- **DB & Side Effects:** `branchBelongsToLibrary`, tenant-tz default `purchaseDate`, `NOT_APPLICABLE -> NONE` enum mapping, atomic `audit_logs` + `outbox_events` (`ASSETS.REGISTER.CREATED` v1)

### 2. `PATCH /api/v1/admin/assets/:id`
- **Handler:** `AdminAssetsRegisterCommandController.updateAsset` -> `AdminAssetsRegisterCommandService.updateAsset`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional)
- **DTO:** `AdminAssetsRegisterUpdateDto` (at least one updatable field required; `name`, `category`, `locationWithinBranch`, `purchaseCostMinor`, `currentBookValueMinor`, `vendorName`, `vendorContact`, `warrantyExpiryDate`, `status`, `lastServiceDate`, `nextScheduledServiceDate`, `serialNumber`, `notes`)
- **Status:** `200 OK` (`ADMIN.ASSETS.UPDATED`) | `400` | `401` | `403` | `404` | `503`
- **DB & Side Effects:** `FOR UPDATE OF a` lock, cross-field date/money checks against locked row, qualified `RETURNING` subquery, atomic `audit_logs` + `outbox_events` (`ASSETS.REGISTER.UPDATED` v1)

### 3. `PATCH /api/v1/admin/assets/:id/amc`
- **Handler:** `AdminAssetsRegisterCommandController.updateAmc` -> `AdminAssetsRegisterCommandService.updateAmc`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional)
- **DTO:** `AdminAssetsRegisterUpdateAmcDto` (`amcStatus`, `amcVendorName?`, `amcVendorContact?`, `amcExpiryDate?`, `lastServiceDate?`, `nextScheduledServiceDate?`, `notes?` — empty string clears notes to `null`)
- **Status:** `200 OK` (`ADMIN.ASSETS.AMC_UPDATED`) | `400` | `401` | `403` | `404` | `503`
- **DB & Side Effects:** `FOR UPDATE OF a` lock, `NOT_APPLICABLE -> NONE` enum mapping, qualified `RETURNING` subquery, atomic `audit_logs` + `outbox_events` (`ASSETS.REGISTER.AMC_UPDATED` v1)

### 4. `DELETE /api/v1/admin/assets/:id`
- **Handler:** `AdminAssetsRegisterCommandController.deleteAsset` -> `AdminAssetsRegisterCommandService.deleteAsset`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional). Naturally idempotent soft-delete.
- **Status:** `200 OK` (`ADMIN.ASSETS.DELETED`) | `400` | `401` | `403` | `404` | `503`
- **DB & Side Effects:** `FOR UPDATE OF a` lock, sets `deleted_at = NOW(), revision = revision + 1`, atomic `audit_logs` + `outbox_events` (`ASSETS.REGISTER.DELETED` v1). *(Cross-module note: currently also soft-deletes open `PENDING`/`IN_PROGRESS` rows in `public.manager_asset_maintenance_logs`; planned to migrate to owner event consumer of `ASSETS.REGISTER.DELETED`.)*

### 5. `GET /api/v1/admin/assets`
- **Handler:** `AdminAssetsRegisterQueryController.listAssets` -> `AdminAssetsRegisterService.listAssets`
- **Query DTO:** `AdminAssetsRegisterListQueryDto` (`branchId?`, `category?`, `status?`, `amcStatus?`, `page?`, `limit?` max 100, `search?` max 120 escaped with `ESCAPE '\\'`, `format?` `'json'|'rag'`)
- **Sort:** deterministic `ORDER BY a.created_at DESC, a.id DESC`
- **Query formats:** `?format=rag` strips `vendorContact`, `amcVendorContact`, `serialNumber`, and standard PII keys.

### 6. `GET /api/v1/admin/assets/kpis`
- **Handler:** `AdminAssetsRegisterQueryController.getKpis` -> `AdminAssetsRegisterService.getKpis`
- **Query DTO:** `AdminAssetsRegisterKpiQueryDto` (`branchId?`, `format?` `'json'|'rag'`)
- **Response Fields:** `totalAssets`, `operationalCount`, `maintenanceRequiredCount`, `underRepairCount`, `disposedCount`, `activeAmcCount`, `expiredAmcCount`, `warrantyExpiringSoonCount` (tenant-tz `[today, today+30d]`, excludes `DISPOSED`/`RETIRED`), `totalPurchaseCostMinor`, `totalBookValueMinor`, `currency`.

### 7. `GET /api/v1/admin/assets/:id`
- **Handler:** `AdminAssetsRegisterQueryController.getAssetById` -> `AdminAssetsRegisterService.getAssetById`
- **Query formats:** `?format=rag` supported with PII redaction.

## Emitted Domain Events (Rule 50, v1 via `public.outbox_events`)
| Event | Constant | Aggregate | Transport |
|---|---|---|---|
| `ASSETS.REGISTER.CREATED` | `ADMIN_ASSETS_REGISTER_EVENTS.CREATED` | `assetId` | Transactional `public.outbox_events` |
| `ASSETS.REGISTER.UPDATED` | `ADMIN_ASSETS_REGISTER_EVENTS.UPDATED` | `assetId` | Transactional `public.outbox_events` |
| `ASSETS.REGISTER.AMC_UPDATED` | `ADMIN_ASSETS_REGISTER_EVENTS.AMC_UPDATED` | `assetId` | Transactional `public.outbox_events` |
| `ASSETS.REGISTER.DELETED` | `ADMIN_ASSETS_REGISTER_EVENTS.DELETED` | `assetId` | Transactional `public.outbox_events` |

## Consumed Events
None.
