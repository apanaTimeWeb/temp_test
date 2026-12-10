# Admin settings-security Frozen API & Event Contract

Base path: `/api/v1/admin/settings/security` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `PUT /api/v1/admin/settings/security/policy`
- **Handler**: `AdminSettingsSecurityCommandController.upsertPolicy` → `AdminSettingsSecurityService.upsertPolicy()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSettingsSecurityPolicyUpsertDto` (admin-settings-security.dto.ts): fields not statically extractable
  - `AdminSettingsSecurityPolicyResponseDto` (admin-settings-security.dto.ts): fields not statically extractable
  - `AdminSettingsSecurityListQueryDto` (admin-settings-security.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/admin/settings/security/policy`
- **Handler**: `AdminSettingsSecurityQueryController.getPolicy` → `AdminSettingsSecurityService.getPolicy()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSettingsSecurityPolicyUpsertDto` (admin-settings-security.dto.ts): fields not statically extractable
  - `AdminSettingsSecurityPolicyResponseDto` (admin-settings-security.dto.ts): fields not statically extractable
  - `AdminSettingsSecurityListQueryDto` (admin-settings-security.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `GET /api/v1/admin/settings/security/fraud-alerts`
- **Handler**: `AdminSettingsSecurityQueryController.listFraudAlerts` → `AdminSettingsSecurityService.listFraudAlerts()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSettingsSecurityPolicyUpsertDto` (admin-settings-security.dto.ts): fields not statically extractable
  - `AdminSettingsSecurityPolicyResponseDto` (admin-settings-security.dto.ts): fields not statically extractable
  - `AdminSettingsSecurityListQueryDto` (admin-settings-security.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `ADMIN.SETTINGS_SECURITY.POLICY_UPDATED`
- Constant: `POLICY_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
