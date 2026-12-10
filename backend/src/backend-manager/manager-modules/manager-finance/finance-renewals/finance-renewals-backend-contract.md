# Manager finance-renewals Frozen API & Event Contract

Base path: `/api/v1/manager/finance/renewals` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/finance/renewals/:id/renew`
- **Handler**: `ManagerFinanceRenewalsCommandController.renewMember` → `ManagerFinanceRenewalsService.renewMember()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerFinanceRenewalsListQueryDto` (manager-finance-renewals.dto.ts): `branchId`, `daysAhead`
  - `RenewManagerMemberDto` (manager-finance-renewals.dto.ts): `discountMinor`, `remark`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/manager/finance/renewals/:id/reminder`
- **Handler**: `ManagerFinanceRenewalsCommandController.sendReminder` → `ManagerFinanceRenewalsService.sendReminder()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerFinanceRenewalsListQueryDto` (manager-finance-renewals.dto.ts): `branchId`, `daysAhead`
  - `RenewManagerMemberDto` (manager-finance-renewals.dto.ts): `discountMinor`, `remark`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/finance/renewals`
- **Handler**: `ManagerFinanceRenewalsQueryController.listRenewals` → `ManagerFinanceRenewalsService.listRenewals()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerFinanceRenewalsListQueryDto` (manager-finance-renewals.dto.ts): `branchId`, `daysAhead`
  - `RenewManagerMemberDto` (manager-finance-renewals.dto.ts): `discountMinor`, `remark`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/finance/renewals/export-csv`
- **Handler**: `ManagerFinanceRenewalsQueryController.exportCsv` → `ManagerFinanceRenewalsService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerFinanceRenewalsListQueryDto` (manager-finance-renewals.dto.ts): `branchId`, `daysAhead`
  - `RenewManagerMemberDto` (manager-finance-renewals.dto.ts): `discountMinor`, `remark`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.finance.renewals.renewed`
- Constant: `RENEWED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.finance.renewals.reminder_sent`
- Constant: `REMINDER_SENT`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
