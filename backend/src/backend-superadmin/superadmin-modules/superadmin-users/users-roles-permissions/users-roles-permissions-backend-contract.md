# Superadmin users-roles-permissions Frozen API & Event Contract

Base path: `/api/v1/superadmin/users/roles-permissions` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/users/roles-permissions`
- **Handler**: `SuperadminUsersRolesPermissionsCommandController.create` → `SuperadminUsersRolesPermissionsRoleCreateService.create()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.users.roles.view`, `superadmin.users.roles.create`, `superadmin.users.roles.update`
- **Validated input schemas**:
  - `SuperadminUsersRoleCreateSchema` (superadmin-users-roles-permissions-role-create-request.dto.ts): `name`, `description`, `baseRoleKey`
  - `SuperadminUsersRolePermissionUpdateSchema` (superadmin-users-roles-permissions-role-create-request.dto.ts): `roleKey`, `permissions`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PUT /api/v1/superadmin/users/roles-permissions/matrix`
- **Handler**: `SuperadminUsersRolesPermissionsCommandController.updateMatrix` → `SuperadminUsersRolesPermissionsRoleCreateService.updatePermissions()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.users.roles.view`, `superadmin.users.roles.create`, `superadmin.users.roles.update`
- **Validated input schemas**:
  - `SuperadminUsersRoleCreateSchema` (superadmin-users-roles-permissions-role-create-request.dto.ts): `name`, `description`, `baseRoleKey`
  - `SuperadminUsersRolePermissionUpdateSchema` (superadmin-users-roles-permissions-role-create-request.dto.ts): `roleKey`, `permissions`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/superadmin/users/roles-permissions`
- **Handler**: `SuperadminUsersRolesPermissionsQueryController.list` → `SuperadminUsersRolesPermissionsRoleCreateService.list()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.users.roles.view`, `superadmin.users.roles.create`, `superadmin.users.roles.update`
- **Validated input schemas**:
  - `SuperadminUsersRoleCreateSchema` (superadmin-users-roles-permissions-role-create-request.dto.ts): `name`, `description`, `baseRoleKey`
  - `SuperadminUsersRolePermissionUpdateSchema` (superadmin-users-roles-permissions-role-create-request.dto.ts): `roleKey`, `permissions`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.
