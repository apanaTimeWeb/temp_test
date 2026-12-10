# Admin finance-auto-suspend Frozen API & Event Contract

Base path: `/api/v1/admin/finance/auto-suspend` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `PUT /api/v1/admin/finance/auto-suspend/rules`
- **Handler**: `AdminFinanceAutoSuspendCommandController.upsertRule` → `AdminFinanceAutoSuspendService.upsertRule()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinanceAutoSuspendUpsertDto` (admin-finance-auto-suspend.dto.ts): fields not statically extractable
  - `AdminFinanceAutoSuspendListQueryDto` (admin-finance-auto-suspend.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/admin/finance/auto-suspend/execute/:branchId`
- **Handler**: `AdminFinanceAutoSuspendCommandController.executeRun` → `AdminFinanceAutoSuspendService.executeRun()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinanceAutoSuspendUpsertDto` (admin-finance-auto-suspend.dto.ts): fields not statically extractable
  - `AdminFinanceAutoSuspendListQueryDto` (admin-finance-auto-suspend.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `GET /api/v1/admin/finance/auto-suspend/rules`
- **Handler**: `AdminFinanceAutoSuspendQueryController.listRules` → `AdminFinanceAutoSuspendService.listRules()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinanceAutoSuspendUpsertDto` (admin-finance-auto-suspend.dto.ts): fields not statically extractable
  - `AdminFinanceAutoSuspendListQueryDto` (admin-finance-auto-suspend.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.
