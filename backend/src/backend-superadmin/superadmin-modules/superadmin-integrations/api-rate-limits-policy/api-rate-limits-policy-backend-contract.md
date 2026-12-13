# Superadmin api-rate-limits-policy Frozen API & Event Contract

Base path: `/api/v1/superadmin/api-rate-limits/policy` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `PUT /api/v1/superadmin/api-rate-limits/policy`
- **Handler**: `SuperadminApiRateLimitsPolicyCommandController.upsert` → `SuperadminApiRateLimitsPolicyService.upsert()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminApiRateLimitsPolicyRateLimitUpdateRequestDto` (PUT) and `SuperadminApiRateLimitsPolicyFilterDto` (GET).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/superadmin/api-rate-limits/policy`
- **Handler**: `SuperadminApiRateLimitsPolicyQueryController.list` → `SuperadminApiRateLimitsPolicyService.list()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminApiRateLimitsPolicyRateLimitUpdateRequestDto` (PUT) and `SuperadminApiRateLimitsPolicyFilterDto` (GET).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.
