# Manager assets-maintenance Frozen API & Event Contract

Base path: `/api/v1/manager/assets/maintenance` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/assets/maintenance`
- **Handler**: `ManagerAssetsMaintenanceCommandController.createLog` → `ManagerAssetsMaintenanceService.createLog()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAssetsMaintenanceQueryDto` (manager-assets-maintenance.dto.ts): `branchId`, `status`
  - `CreateManagerAssetMaintenanceDto` (manager-assets-maintenance.dto.ts): `scheduledDate`, `vendorName`, `costMinor`
  - `UpdateManagerAssetMaintenanceStatusDto` (manager-assets-maintenance.dto.ts): `costMinor`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/manager/assets/maintenance/:id/status`
- **Handler**: `ManagerAssetsMaintenanceCommandController.updateStatus` → `ManagerAssetsMaintenanceService.updateStatus()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAssetsMaintenanceQueryDto` (manager-assets-maintenance.dto.ts): `branchId`, `status`
  - `CreateManagerAssetMaintenanceDto` (manager-assets-maintenance.dto.ts): `scheduledDate`, `vendorName`, `costMinor`
  - `UpdateManagerAssetMaintenanceStatusDto` (manager-assets-maintenance.dto.ts): `costMinor`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/assets/maintenance`
- **Handler**: `ManagerAssetsMaintenanceQueryController.listLogs` → `ManagerAssetsMaintenanceService.listLogs()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAssetsMaintenanceQueryDto` (manager-assets-maintenance.dto.ts): `branchId`, `status`
  - `CreateManagerAssetMaintenanceDto` (manager-assets-maintenance.dto.ts): `scheduledDate`, `vendorName`, `costMinor`
  - `UpdateManagerAssetMaintenanceStatusDto` (manager-assets-maintenance.dto.ts): `costMinor`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/assets/maintenance/export-csv`
- **Handler**: `ManagerAssetsMaintenanceQueryController.exportCsv` → `ManagerAssetsMaintenanceService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAssetsMaintenanceQueryDto` (manager-assets-maintenance.dto.ts): `branchId`, `status`
  - `CreateManagerAssetMaintenanceDto` (manager-assets-maintenance.dto.ts): `scheduledDate`, `vendorName`, `costMinor`
  - `UpdateManagerAssetMaintenanceStatusDto` (manager-assets-maintenance.dto.ts): `costMinor`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.
