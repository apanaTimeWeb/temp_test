# Manager members-alumni Frozen API & Event Contract

Base path: `/api/v1/manager/members/alumni` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/members/alumni`
- **Handler**: `ManagerMembersAlumniCommandController.createAlumniRecord` → `ManagerMembersAlumniService.createAlumniRecord()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerMembersAlumniListQueryDto` (manager-members-alumni.dto.ts): `branchId`
  - `CreateManagerAlumniRecordDto` (manager-members-alumni.dto.ts): `designation`, `testimonial`, `depositSettlementStatus`, `depositAmountMinor`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/manager/members/alumni`
- **Handler**: `ManagerMembersAlumniQueryController.listAlumni` → `ManagerMembersAlumniService.listAlumni()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerMembersAlumniListQueryDto` (manager-members-alumni.dto.ts): `branchId`
  - `CreateManagerAlumniRecordDto` (manager-members-alumni.dto.ts): `designation`, `testimonial`, `depositSettlementStatus`, `depositAmountMinor`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.members.alumni.recorded`
- Constant: `RECORDED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
