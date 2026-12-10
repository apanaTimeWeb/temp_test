# Manager accounting-daily-settlement Frozen API & Event Contract

Base path: `/api/v1/manager/accounts/daily-settlements` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/accounts/daily-settlements/:shift/settle`
- **Handler**: `ManagerAccountingDailySettlementCommandController.settleShift` → `ManagerAccountingDailySettlementService.settleShift()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerDailySettlementQueryDto` (manager-accounting-daily-settlement.dto.ts): `branchId`, `date`, `status`
  - `SettleManagerShiftDto` (manager-accounting-daily-settlement.dto.ts): `settlementDate`, `managerId`, `managerName`, `openingCashMinor`, `bankDepositSlipUrl`, `bankReferenceNumber`, `managerNotes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/manager/accounts/daily-settlements`
- **Handler**: `ManagerAccountingDailySettlementQueryController.listSettlements` → `ManagerAccountingDailySettlementService.listSettlements()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerDailySettlementQueryDto` (manager-accounting-daily-settlement.dto.ts): `branchId`, `date`, `status`
  - `SettleManagerShiftDto` (manager-accounting-daily-settlement.dto.ts): `settlementDate`, `managerId`, `managerName`, `openingCashMinor`, `bankDepositSlipUrl`, `bankReferenceNumber`, `managerNotes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/accounts/daily-settlements/kpis`
- **Handler**: `ManagerAccountingDailySettlementQueryController.getKpis` → `ManagerAccountingDailySettlementService.getKpis()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerDailySettlementQueryDto` (manager-accounting-daily-settlement.dto.ts): `branchId`, `date`, `status`
  - `SettleManagerShiftDto` (manager-accounting-daily-settlement.dto.ts): `settlementDate`, `managerId`, `managerName`, `openingCashMinor`, `bankDepositSlipUrl`, `bankReferenceNumber`, `managerNotes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/accounts/daily-settlements/export-csv`
- **Handler**: `ManagerAccountingDailySettlementQueryController.exportCsv` → `ManagerAccountingDailySettlementService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerDailySettlementQueryDto` (manager-accounting-daily-settlement.dto.ts): `branchId`, `date`, `status`
  - `SettleManagerShiftDto` (manager-accounting-daily-settlement.dto.ts): `settlementDate`, `managerId`, `managerName`, `openingCashMinor`, `bankDepositSlipUrl`, `bankReferenceNumber`, `managerNotes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.accounting.daily_settlement.settled`
- Constant: `SETTLED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
