# Manager assets-register Frozen API & Event Contract

Base path: `/api/v1/manager/assets/register` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/assets/register`
- **Handler**: `ManagerAssetsRegisterCommandController.createAsset` → `ManagerAssetsRegisterService.createAsset()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAssetsRegisterQueryDto` (manager-assets-register.dto.ts): `branchId`, `status`
  - `CreateManagerAssetDto` (manager-assets-register.dto.ts): `locationWithinBranch`, `purchaseDate`, `vendorName`, `serialNumber`, `notes`
  - `UpdateManagerAssetDto` (manager-assets-register.dto.ts): `name`, `locationWithinBranch`, `status`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/manager/assets/register/:id`
- **Handler**: `ManagerAssetsRegisterCommandController.updateAsset` → `ManagerAssetsRegisterService.updateAsset()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAssetsRegisterQueryDto` (manager-assets-register.dto.ts): `branchId`, `status`
  - `CreateManagerAssetDto` (manager-assets-register.dto.ts): `locationWithinBranch`, `purchaseDate`, `vendorName`, `serialNumber`, `notes`
  - `UpdateManagerAssetDto` (manager-assets-register.dto.ts): `name`, `locationWithinBranch`, `status`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `DELETE /api/v1/manager/assets/register/:id`
- **Handler**: `ManagerAssetsRegisterCommandController.deleteAsset` → `ManagerAssetsRegisterService.deleteAsset()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAssetsRegisterQueryDto` (manager-assets-register.dto.ts): `branchId`, `status`
  - `CreateManagerAssetDto` (manager-assets-register.dto.ts): `locationWithinBranch`, `purchaseDate`, `vendorName`, `serialNumber`, `notes`
  - `UpdateManagerAssetDto` (manager-assets-register.dto.ts): `name`, `locationWithinBranch`, `status`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/assets/register`
- **Handler**: `ManagerAssetsRegisterQueryController.listAssets` → `ManagerAssetsRegisterService.listAssets()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAssetsRegisterQueryDto` (manager-assets-register.dto.ts): `branchId`, `status`
  - `CreateManagerAssetDto` (manager-assets-register.dto.ts): `locationWithinBranch`, `purchaseDate`, `vendorName`, `serialNumber`, `notes`
  - `UpdateManagerAssetDto` (manager-assets-register.dto.ts): `name`, `locationWithinBranch`, `status`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 5. `GET /api/v1/manager/assets/register/export-csv`
- **Handler**: `ManagerAssetsRegisterQueryController.exportCsv` → `ManagerAssetsRegisterService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAssetsRegisterQueryDto` (manager-assets-register.dto.ts): `branchId`, `status`
  - `CreateManagerAssetDto` (manager-assets-register.dto.ts): `locationWithinBranch`, `purchaseDate`, `vendorName`, `serialNumber`, `notes`
  - `UpdateManagerAssetDto` (manager-assets-register.dto.ts): `name`, `locationWithinBranch`, `status`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.assets.register.created`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.assets.register.updated`
- Constant: `UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.assets.register.deleted`
- Constant: `DELETED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
