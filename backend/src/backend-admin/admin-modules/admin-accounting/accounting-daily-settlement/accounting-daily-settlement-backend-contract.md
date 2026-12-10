# Admin accounting-daily-settlement Frozen API & Event Contract

Base path: `/api/v1/admin/accounting/daily-settlement` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/accounting/daily-settlement`
- **Handler**: `AdminAccountingDailySettlementCommandController.createSettlement` → `AdminAccountingDailySettlementService.createSettlement()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAccountingDailySettlementCreateDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementVerifyDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementListQueryDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/accounting/daily-settlement/:id/verify`
- **Handler**: `AdminAccountingDailySettlementCommandController.verifySettlement` → `AdminAccountingDailySettlementService.verifySettlement()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAccountingDailySettlementCreateDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementVerifyDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementListQueryDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `PATCH /api/v1/admin/accounting/daily-settlement/:id/approve`
- **Handler**: `AdminAccountingDailySettlementCommandController.approveSettlement` → `AdminAccountingDailySettlementService.verifySettlement()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAccountingDailySettlementCreateDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementVerifyDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementListQueryDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 4. `PATCH /api/v1/admin/accounting/daily-settlement/:id/flag-discrepancy`
- **Handler**: `AdminAccountingDailySettlementCommandController.flagDiscrepancy` → `AdminAccountingDailySettlementService.verifySettlement()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAccountingDailySettlementCreateDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementVerifyDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementListQueryDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 5. `GET /api/v1/admin/accounting/daily-settlement`
- **Handler**: `AdminAccountingDailySettlementQueryController.listSettlements` → `AdminAccountingDailySettlementService.listSettlements()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAccountingDailySettlementCreateDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementVerifyDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementListQueryDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 6. `GET /api/v1/admin/accounting/daily-settlement/kpis`
- **Handler**: `AdminAccountingDailySettlementQueryController.getKpis` → `AdminAccountingDailySettlementService.getKpis()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAccountingDailySettlementCreateDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementVerifyDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementListQueryDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 7. `GET /api/v1/admin/accounting/daily-settlement/:id`
- **Handler**: `AdminAccountingDailySettlementQueryController.getSettlementById` → `AdminAccountingDailySettlementService.getSettlementById()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAccountingDailySettlementCreateDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementVerifyDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
  - `AdminAccountingDailySettlementListQueryDto` (admin-accounting-daily-settlement.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.
