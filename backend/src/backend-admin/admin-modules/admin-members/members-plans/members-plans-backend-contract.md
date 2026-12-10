# Admin members-plans Frozen API & Event Contract

Base path: `/api/v1/admin/members/plans` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/members/plans`
- **Handler**: `AdminMembersPlansCommandController.createPlan` → `AdminMembersPlansService.createPlan()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersPlanCreateDto` (admin-members-plans.dto.ts): fields not statically extractable
  - `AdminMembersPlanUpdateDto` (admin-members-plans.dto.ts): fields not statically extractable
  - `AdminMembersPlansListQueryDto` (admin-members-plans.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/members/plans/:id`
- **Handler**: `AdminMembersPlansCommandController.updatePlan` → `AdminMembersPlansService.updatePlan()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersPlanCreateDto` (admin-members-plans.dto.ts): fields not statically extractable
  - `AdminMembersPlanUpdateDto` (admin-members-plans.dto.ts): fields not statically extractable
  - `AdminMembersPlansListQueryDto` (admin-members-plans.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `DELETE /api/v1/admin/members/plans/:id`
- **Handler**: `AdminMembersPlansCommandController.deletePlan` → `AdminMembersPlansService.deletePlan()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersPlanCreateDto` (admin-members-plans.dto.ts): fields not statically extractable
  - `AdminMembersPlanUpdateDto` (admin-members-plans.dto.ts): fields not statically extractable
  - `AdminMembersPlansListQueryDto` (admin-members-plans.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 4. `GET /api/v1/admin/members/plans`
- **Handler**: `AdminMembersPlansQueryController.listPlans` → `AdminMembersPlansService.listPlans()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersPlanCreateDto` (admin-members-plans.dto.ts): fields not statically extractable
  - `AdminMembersPlanUpdateDto` (admin-members-plans.dto.ts): fields not statically extractable
  - `AdminMembersPlansListQueryDto` (admin-members-plans.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `ADMIN.MEMBERS_PLANS.CREATED`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `ADMIN.MEMBERS_PLANS.UPDATED`
- Constant: `UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `ADMIN.MEMBERS_PLANS.DELETED`
- Constant: `DELETED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
