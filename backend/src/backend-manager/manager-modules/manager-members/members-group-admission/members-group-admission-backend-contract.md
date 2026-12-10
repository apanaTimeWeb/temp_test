# Manager members-group-admission Frozen API & Event Contract

Base path: `/api/v1/manager/members/group-admission` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/members/group-admission`
- **Handler**: `ManagerMembersGroupAdmissionCommandController.createGroupAdmission` → `ManagerMembersGroupAdmissionService.createGroupAdmission()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `GroupAdmissionMemberItemDto` (manager-members-group-admission.dto.ts): `lockerId`
  - `CreateManagerGroupAdmissionDto` (manager-members-group-admission.dto.ts): `organizationName`, `discountMinor`
  - `ManagerGroupAdmissionListQueryDto` (manager-members-group-admission.dto.ts): `branchId`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/manager/members/group-admission`
- **Handler**: `ManagerMembersGroupAdmissionQueryController.listGroups` → `ManagerMembersGroupAdmissionService.listGroups()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `GroupAdmissionMemberItemDto` (manager-members-group-admission.dto.ts): `lockerId`
  - `CreateManagerGroupAdmissionDto` (manager-members-group-admission.dto.ts): `organizationName`, `discountMinor`
  - `ManagerGroupAdmissionListQueryDto` (manager-members-group-admission.dto.ts): `branchId`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/members/group-admission/:id`
- **Handler**: `ManagerMembersGroupAdmissionQueryController.getGroupById` → `ManagerMembersGroupAdmissionService.getGroupById()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `GroupAdmissionMemberItemDto` (manager-members-group-admission.dto.ts): `lockerId`
  - `CreateManagerGroupAdmissionDto` (manager-members-group-admission.dto.ts): `organizationName`, `discountMinor`
  - `ManagerGroupAdmissionListQueryDto` (manager-members-group-admission.dto.ts): `branchId`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.members.group_admission.created`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
