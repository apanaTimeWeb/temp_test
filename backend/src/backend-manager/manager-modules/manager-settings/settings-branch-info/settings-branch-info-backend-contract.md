# Manager settings-branch-info Frozen API & Event Contract

Base path: `/api/v1/manager/settings/branch-info` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `PATCH /api/v1/manager/settings/branch-info`
- **Handler**: `ManagerSettingsBranchInfoCommandController.updateBranchInfo` → `ManagerSettingsBranchInfoService.updateBranchInfo()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerBranchInfoQueryDto` (manager-settings-branch-info.dto.ts): `branchId`
  - `UpdateManagerBranchInfoDto` (manager-settings-branch-info.dto.ts): `timingLabel`, `supportPhone`, `supportEmail`, `wifiSsid`, `wifiPassword`, `wifiSecurity`, `wifiFrequency`, `wifiInstructions`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/manager/settings/branch-info`
- **Handler**: `ManagerSettingsBranchInfoQueryController.getBranchInfo` → `ManagerSettingsBranchInfoService.getBranchInfo()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerBranchInfoQueryDto` (manager-settings-branch-info.dto.ts): `branchId`
  - `UpdateManagerBranchInfoDto` (manager-settings-branch-info.dto.ts): `timingLabel`, `supportPhone`, `supportEmail`, `wifiSsid`, `wifiPassword`, `wifiSecurity`, `wifiFrequency`, `wifiInstructions`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.
