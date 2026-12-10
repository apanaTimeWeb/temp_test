# Manager communication-complaints Frozen API & Event Contract

Base path: `/api/v1/manager/communication/complaints` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/communication/complaints`
- **Handler**: `ManagerCommunicationComplaintsCommandController.createComplaint` → `ManagerCommunicationComplaintsService.createComplaint()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerComplaintsQueryDto` (manager-communication-complaints.dto.ts): `branchId`, `status`
  - `CreateManagerComplaintDto` (manager-communication-complaints.dto.ts): `memberId`, `anonymous`, `priority`, `seatNumber`
  - `ResolveManagerComplaintDto` (manager-communication-complaints.dto.ts): `resolvedNote`, `escalateToHq`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/manager/communication/complaints/:id/status`
- **Handler**: `ManagerCommunicationComplaintsCommandController.resolveComplaint` → `ManagerCommunicationComplaintsService.resolveComplaint()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerComplaintsQueryDto` (manager-communication-complaints.dto.ts): `branchId`, `status`
  - `CreateManagerComplaintDto` (manager-communication-complaints.dto.ts): `memberId`, `anonymous`, `priority`, `seatNumber`
  - `ResolveManagerComplaintDto` (manager-communication-complaints.dto.ts): `resolvedNote`, `escalateToHq`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/communication/complaints`
- **Handler**: `ManagerCommunicationComplaintsQueryController.listComplaints` → `ManagerCommunicationComplaintsService.listComplaints()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerComplaintsQueryDto` (manager-communication-complaints.dto.ts): `branchId`, `status`
  - `CreateManagerComplaintDto` (manager-communication-complaints.dto.ts): `memberId`, `anonymous`, `priority`, `seatNumber`
  - `ResolveManagerComplaintDto` (manager-communication-complaints.dto.ts): `resolvedNote`, `escalateToHq`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.
