# Manager seats-history Frozen API & Event Contract

Base path: `/api/v1/manager/seats/history` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/manager/seats/history`
- **Handler**: `ManagerSeatsHistoryQueryController.listHistory` → `ManagerSeatsHistoryService.listHistory()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerSeatsHistoryQueryDto` (manager-seats-history.dto.ts): `branchId`, `seatId`, `memberId`, `status`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.
