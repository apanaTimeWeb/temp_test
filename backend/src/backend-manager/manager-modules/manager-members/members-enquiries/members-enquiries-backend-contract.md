# Manager members-enquiries Frozen API & Event Contract

Base path: `/api/v1/manager/members/enquiries` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/members/enquiries`
- **Handler**: `ManagerMembersEnquiriesCommandController.createEnquiry` → `ManagerMembersEnquiriesService.createEnquiry()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerEnquiriesListQueryDto` (manager-members-enquiries.dto.ts): `branchId`, `status`
  - `CreateManagerEnquiryDto` (manager-members-enquiries.dto.ts): `preferredShift`, `source`, `handledBy`, `notes`
  - `AddManagerEnquiryFollowUpDto` (manager-members-enquiries.dto.ts): `byStaffName`
  - `UpdateManagerEnquiryStatusDto` (manager-members-enquiries.dto.ts): `reason`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/manager/members/enquiries/:id/follow-ups`
- **Handler**: `ManagerMembersEnquiriesCommandController.addFollowUp` → `ManagerMembersEnquiriesService.addFollowUp()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerEnquiriesListQueryDto` (manager-members-enquiries.dto.ts): `branchId`, `status`
  - `CreateManagerEnquiryDto` (manager-members-enquiries.dto.ts): `preferredShift`, `source`, `handledBy`, `notes`
  - `AddManagerEnquiryFollowUpDto` (manager-members-enquiries.dto.ts): `byStaffName`
  - `UpdateManagerEnquiryStatusDto` (manager-members-enquiries.dto.ts): `reason`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `PATCH /api/v1/manager/members/enquiries/:id/status`
- **Handler**: `ManagerMembersEnquiriesCommandController.updateStatus` → `ManagerMembersEnquiriesService.updateStatus()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerEnquiriesListQueryDto` (manager-members-enquiries.dto.ts): `branchId`, `status`
  - `CreateManagerEnquiryDto` (manager-members-enquiries.dto.ts): `preferredShift`, `source`, `handledBy`, `notes`
  - `AddManagerEnquiryFollowUpDto` (manager-members-enquiries.dto.ts): `byStaffName`
  - `UpdateManagerEnquiryStatusDto` (manager-members-enquiries.dto.ts): `reason`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/members/enquiries`
- **Handler**: `ManagerMembersEnquiriesQueryController.listEnquiries` → `ManagerMembersEnquiriesService.listEnquiries()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerEnquiriesListQueryDto` (manager-members-enquiries.dto.ts): `branchId`, `status`
  - `CreateManagerEnquiryDto` (manager-members-enquiries.dto.ts): `preferredShift`, `source`, `handledBy`, `notes`
  - `AddManagerEnquiryFollowUpDto` (manager-members-enquiries.dto.ts): `byStaffName`
  - `UpdateManagerEnquiryStatusDto` (manager-members-enquiries.dto.ts): `reason`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 5. `GET /api/v1/manager/members/enquiries/:id`
- **Handler**: `ManagerMembersEnquiriesQueryController.getEnquiryById` → `ManagerMembersEnquiriesService.getEnquiryById()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerEnquiriesListQueryDto` (manager-members-enquiries.dto.ts): `branchId`, `status`
  - `CreateManagerEnquiryDto` (manager-members-enquiries.dto.ts): `preferredShift`, `source`, `handledBy`, `notes`
  - `AddManagerEnquiryFollowUpDto` (manager-members-enquiries.dto.ts): `byStaffName`
  - `UpdateManagerEnquiryStatusDto` (manager-members-enquiries.dto.ts): `reason`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.members.enquiries.created`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.members.enquiries.follow_up_added`
- Constant: `FOLLOW_UP_ADDED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.members.enquiries.status_updated`
- Constant: `STATUS_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
