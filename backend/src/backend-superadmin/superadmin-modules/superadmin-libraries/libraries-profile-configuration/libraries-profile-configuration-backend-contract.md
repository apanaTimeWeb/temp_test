# Superadmin libraries-profile-configuration Frozen API & Event Contract

Base path: `/api/v1/superadmin/libraries/profile` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `PATCH /api/v1/superadmin/libraries/profile`
- **Handler**: `SuperadminLibrariesProfileConfigurationCommandController.updateProfile` → `SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `LibraryProfileUpdateRequestSchema` (superadmin-libraries-profile-configuration-library-profile-update-request.dto.ts): `fullName`, `email`, `phone`
  - `SuperadminLibrariesProfileConfigurationLibraryProfileUpdateRequestDto` (superadmin-libraries-profile-configuration-library-profile-update-request.dto.ts): fields not statically extractable
  - `SuperadminLibrariesProfileConfigurationCommandResponseDto` (superadmin-libraries-profile-configuration-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PUT /api/v1/superadmin/libraries/profile`
- **Handler**: `SuperadminLibrariesProfileConfigurationCommandController.replaceProfile` → `SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `LibraryProfileUpdateRequestSchema` (superadmin-libraries-profile-configuration-library-profile-update-request.dto.ts): `fullName`, `email`, `phone`
  - `SuperadminLibrariesProfileConfigurationLibraryProfileUpdateRequestDto` (superadmin-libraries-profile-configuration-library-profile-update-request.dto.ts): fields not statically extractable
  - `SuperadminLibrariesProfileConfigurationCommandResponseDto` (superadmin-libraries-profile-configuration-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/superadmin/libraries/profile`
- **Handler**: `SuperadminLibrariesProfileConfigurationQueryController.getProfile` → `SuperadminLibrariesProfileConfigurationLibraryProfileQueryService.getProfileRag()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto` (superadmin-libraries-profile-configuration-library-profile-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `LIBRARIES.PROFILE.UPDATED`
- Constant: `PROFILE_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
