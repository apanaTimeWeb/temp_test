# Manager finance-trust-scores Frozen API & Event Contract

Base path: `/api/v1/manager/finance/trust-scores` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/manager/finance/trust-scores`
- **Handler**: `ManagerFinanceTrustScoresQueryController.listTrustScores` → `ManagerFinanceTrustScoresService.listTrustScores()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerTrustScoresQueryDto` (manager-finance-trust-scores.dto.ts): `branchId`, `badge`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/manager/finance/trust-scores/export-csv`
- **Handler**: `ManagerFinanceTrustScoresQueryController.exportCsv` → `ManagerFinanceTrustScoresService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerTrustScoresQueryDto` (manager-finance-trust-scores.dto.ts): `branchId`, `badge`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/finance/trust-scores/:smartId`
- **Handler**: `ManagerFinanceTrustScoresQueryController.getBySmartId` → `ManagerFinanceTrustScoresService.getBySmartId()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerTrustScoresQueryDto` (manager-finance-trust-scores.dto.ts): `branchId`, `badge`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.
