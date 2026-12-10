# Superadmin features-tenant-overrides Frozen API & Event Contract

Base path: `/api/v1/superadmin/features/tenant-overrides` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/features/tenant-overrides`
- **Handler**: `SuperadminFeaturesTenantOverridesCommandController.save` → `SuperadminFeaturesTenantOverridesQueryService.save()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.features.tenant_overrides.view`, `superadmin.features.tenant_overrides.save`, `superadmin.features.tenant_overrides.delete`
- **Validated input schemas**:
  - `SuperadminTenantModuleOverrideSaveSchema` (superadmin-features-tenant-overrides-save-request.dto.ts): `tenantId`, `tenantName`, `branchId`, `branchName`, `moduleId`, `moduleName`, `overrideStatus`, `reason`, `expiresAt`
  - `SuperadminFeaturesTenantOverridesSaveRequestDto` (superadmin-features-tenant-overrides-save-request.dto.ts): `branchId`, `branchName`, `expiresAt`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `DELETE /api/v1/superadmin/features/tenant-overrides/:overrideId`
- **Handler**: `SuperadminFeaturesTenantOverridesCommandController.remove` → `SuperadminFeaturesTenantOverridesQueryService.remove()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.features.tenant_overrides.view`, `superadmin.features.tenant_overrides.save`, `superadmin.features.tenant_overrides.delete`
- **Validated input schemas**:
  - `SuperadminTenantModuleOverrideSaveSchema` (superadmin-features-tenant-overrides-save-request.dto.ts): `tenantId`, `tenantName`, `branchId`, `branchName`, `moduleId`, `moduleName`, `overrideStatus`, `reason`, `expiresAt`
  - `SuperadminFeaturesTenantOverridesSaveRequestDto` (superadmin-features-tenant-overrides-save-request.dto.ts): `branchId`, `branchName`, `expiresAt`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/superadmin/features/tenant-overrides`
- **Handler**: `SuperadminFeaturesTenantOverridesQueryController.list` → `SuperadminFeaturesTenantOverridesQueryService.list()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.features.tenant_overrides.view`, `superadmin.features.tenant_overrides.save`, `superadmin.features.tenant_overrides.delete`
- **Validated input schemas**:
  - `SuperadminTenantModuleOverrideSaveSchema` (superadmin-features-tenant-overrides-save-request.dto.ts): `tenantId`, `tenantName`, `branchId`, `branchName`, `moduleId`, `moduleName`, `overrideStatus`, `reason`, `expiresAt`
  - `SuperadminFeaturesTenantOverridesSaveRequestDto` (superadmin-features-tenant-overrides-save-request.dto.ts): `branchId`, `branchName`, `expiresAt`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.
