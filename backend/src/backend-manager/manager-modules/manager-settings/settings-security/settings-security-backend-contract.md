# Manager settings-security Frozen API & Event Contract

Base path: `/api/v1/manager/settings/security` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `PATCH /api/v1/manager/settings/security`
- **Handler**: `ManagerSettingsSecurityCommandController.updateSecurityPolicy` → `ManagerSettingsSecurityService.updateSecurityPolicy()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerSettingsSecurityQueryDto` (manager-settings-security.dto.ts): `branchId`
  - `UpdateManagerSecurityPolicyDto` (manager-settings-security.dto.ts): `mfaRequired`, `sessionTimeoutMinutes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/manager/settings/security`
- **Handler**: `ManagerSettingsSecurityQueryController.getSecurityOverview` → `ManagerSettingsSecurityService.getSecurityOverview()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerSettingsSecurityQueryDto` (manager-settings-security.dto.ts): `branchId`
  - `UpdateManagerSecurityPolicyDto` (manager-settings-security.dto.ts): `mfaRequired`, `sessionTimeoutMinutes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.
