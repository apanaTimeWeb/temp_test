# Admin settings-profile Frozen API & Event Contract

Base path: `/api/v1/admin/settings/profile` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `PATCH /api/v1/admin/settings/profile`
- **Handler**: `AdminSettingsProfileCommandController.updateProfile` → `AdminSettingsProfileService.updateProfile()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSettingsProfileUpdateRequestDto` (admin-settings-profile-update-request.dto.ts): fields not statically extractable
  - `AdminSettingsProfileUpdateRequestListQueryDto` (admin-settings-profile-update-request.dto.ts): fields not statically extractable
  - `AdminSettingsProfileResponseDto` (admin-settings-profile-response.dto.ts): fields not statically extractable
  - `AdminSettingsProfileResponseListQueryDto` (admin-settings-profile-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/admin/settings/profile`
- **Handler**: `AdminSettingsProfileQueryController.getProfile` → `AdminSettingsProfileService.getProfile()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSettingsProfileUpdateRequestDto` (admin-settings-profile-update-request.dto.ts): fields not statically extractable
  - `AdminSettingsProfileUpdateRequestListQueryDto` (admin-settings-profile-update-request.dto.ts): fields not statically extractable
  - `AdminSettingsProfileResponseDto` (admin-settings-profile-response.dto.ts): fields not statically extractable
  - `AdminSettingsProfileResponseListQueryDto` (admin-settings-profile-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `ADMIN.SETTINGS_PROFILE.UPDATED`
- Constant: `UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
