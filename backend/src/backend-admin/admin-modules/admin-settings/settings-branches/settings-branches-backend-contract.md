# Admin settings-branches Frozen API & Event Contract

Base path: `/api/v1/admin/settings/branches` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `PUT /api/v1/admin/settings/branches/:branchId`
- **Handler**: `AdminSettingsBranchesCommandController.upsertBranch` → `AdminSettingsBranchesService.upsertBranch()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSettingsBranchUpsertRequestDto` (admin-settings-branches.dto.ts): fields not statically extractable
  - `AdminSettingsBranchResponseDto` (admin-settings-branches.dto.ts): fields not statically extractable
  - `AdminSettingsBranchesListQueryDto` (admin-settings-branches.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 2. `GET /api/v1/admin/settings/branches`
- **Handler**: `AdminSettingsBranchesQueryController.listBranches` → `AdminSettingsBranchesService.listBranches()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSettingsBranchUpsertRequestDto` (admin-settings-branches.dto.ts): fields not statically extractable
  - `AdminSettingsBranchResponseDto` (admin-settings-branches.dto.ts): fields not statically extractable
  - `AdminSettingsBranchesListQueryDto` (admin-settings-branches.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `ADMIN.SETTINGS_BRANCHES.UPDATED`
- Constant: `UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
