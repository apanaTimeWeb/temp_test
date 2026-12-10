# Manager finance-auto-suspend Frozen API & Event Contract

Base path: `/api/v1/manager/finance/auto-suspend` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/finance/auto-suspend/:id/suspend`
- **Handler**: `ManagerFinanceAutoSuspendCommandController.suspendMember` → `ManagerFinanceAutoSuspendService.suspendMember()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAutoSuspendQueryDto` (manager-finance-auto-suspend.dto.ts): `branchId`, `status`
  - `ManagerAutoSuspendActionDto` (manager-finance-auto-suspend.dto.ts): `reason`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/manager/finance/auto-suspend/:id/reinstate`
- **Handler**: `ManagerFinanceAutoSuspendCommandController.reinstateMember` → `ManagerFinanceAutoSuspendService.reinstateMember()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAutoSuspendQueryDto` (manager-finance-auto-suspend.dto.ts): `branchId`, `status`
  - `ManagerAutoSuspendActionDto` (manager-finance-auto-suspend.dto.ts): `reason`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/finance/auto-suspend`
- **Handler**: `ManagerFinanceAutoSuspendQueryController.listQueue` → `ManagerFinanceAutoSuspendService.listQueue()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAutoSuspendQueryDto` (manager-finance-auto-suspend.dto.ts): `branchId`, `status`
  - `ManagerAutoSuspendActionDto` (manager-finance-auto-suspend.dto.ts): `reason`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/finance/auto-suspend/export-csv`
- **Handler**: `ManagerFinanceAutoSuspendQueryController.exportCsv` → `ManagerFinanceAutoSuspendService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAutoSuspendQueryDto` (manager-finance-auto-suspend.dto.ts): `branchId`, `status`
  - `ManagerAutoSuspendActionDto` (manager-finance-auto-suspend.dto.ts): `reason`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.finance.auto_suspend.suspended`
- Constant: `SUSPENDED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.finance.auto_suspend.reinstated`
- Constant: `REINSTATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
