# Admin assets-register Frozen API & Event Contract

Base path: `/api/v1/admin/assets` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/assets`
- **Handler**: `AdminAssetsRegisterCommandController.createAsset` → `AdminAssetsRegisterService.createAsset()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAssetsRegisterCreateDto` (admin-assets-register.dto.ts): `locationWithinBranch`, `purchaseDate`, `currentBookValueMinor`, `currency`, `vendorName`, `vendorContact`, `warrantyExpiryDate`, `amcStatus`, `amcVendorName`, `amcVendorContact`, `amcExpiryDate`, `lastServiceDate`, `nextScheduledServiceDate`, `status`, `serialNumber`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/assets/:id`
- **Handler**: `AdminAssetsRegisterCommandController.updateAsset` → `AdminAssetsRegisterService.updateAsset()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAssetsRegisterCreateDto` (admin-assets-register.dto.ts): `locationWithinBranch`, `purchaseDate`, `currentBookValueMinor`, `currency`, `vendorName`, `vendorContact`, `warrantyExpiryDate`, `amcStatus`, `amcVendorName`, `amcVendorContact`, `amcExpiryDate`, `lastServiceDate`, `nextScheduledServiceDate`, `status`, `serialNumber`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `PATCH /api/v1/admin/assets/:id/amc`
- **Handler**: `AdminAssetsRegisterCommandController.updateAmc` → `AdminAssetsRegisterService.updateAmc()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAssetsRegisterCreateDto` (admin-assets-register.dto.ts): `locationWithinBranch`, `purchaseDate`, `currentBookValueMinor`, `currency`, `vendorName`, `vendorContact`, `warrantyExpiryDate`, `amcStatus`, `amcVendorName`, `amcVendorContact`, `amcExpiryDate`, `lastServiceDate`, `nextScheduledServiceDate`, `status`, `serialNumber`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 4. `DELETE /api/v1/admin/assets/:id`
- **Handler**: `AdminAssetsRegisterCommandController.deleteAsset` → `AdminAssetsRegisterService.deleteAsset()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAssetsRegisterCreateDto` (admin-assets-register.dto.ts): `locationWithinBranch`, `purchaseDate`, `currentBookValueMinor`, `currency`, `vendorName`, `vendorContact`, `warrantyExpiryDate`, `amcStatus`, `amcVendorName`, `amcVendorContact`, `amcExpiryDate`, `lastServiceDate`, `nextScheduledServiceDate`, `status`, `serialNumber`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 5. `GET /api/v1/admin/assets`
- **Handler**: `AdminAssetsRegisterQueryController.listAssets` → `AdminAssetsRegisterService.listAssets()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAssetsRegisterCreateDto` (admin-assets-register.dto.ts): `locationWithinBranch`, `purchaseDate`, `currentBookValueMinor`, `currency`, `vendorName`, `vendorContact`, `warrantyExpiryDate`, `amcStatus`, `amcVendorName`, `amcVendorContact`, `amcExpiryDate`, `lastServiceDate`, `nextScheduledServiceDate`, `status`, `serialNumber`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 6. `GET /api/v1/admin/assets/kpis`
- **Handler**: `AdminAssetsRegisterQueryController.getKpis` → `AdminAssetsRegisterService.getKpis()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAssetsRegisterCreateDto` (admin-assets-register.dto.ts): `locationWithinBranch`, `purchaseDate`, `currentBookValueMinor`, `currency`, `vendorName`, `vendorContact`, `warrantyExpiryDate`, `amcStatus`, `amcVendorName`, `amcVendorContact`, `amcExpiryDate`, `lastServiceDate`, `nextScheduledServiceDate`, `status`, `serialNumber`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 7. `GET /api/v1/admin/assets/:id`
- **Handler**: `AdminAssetsRegisterQueryController.getAssetById` → `AdminAssetsRegisterService.getAssetById()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAssetsRegisterCreateDto` (admin-assets-register.dto.ts): `locationWithinBranch`, `purchaseDate`, `currentBookValueMinor`, `currency`, `vendorName`, `vendorContact`, `warrantyExpiryDate`, `amcStatus`, `amcVendorName`, `amcVendorContact`, `amcExpiryDate`, `lastServiceDate`, `nextScheduledServiceDate`, `status`, `serialNumber`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `admin.assets.created`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.assets.updated`
- Constant: `UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.assets.amc_updated`
- Constant: `AMC_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.assets.deleted`
- Constant: `DELETED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
