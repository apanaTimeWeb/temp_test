# Superadmin branches-overview Frozen API & Event Contract

Base path: `/api/v1/superadmin/branches` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/branches`
- **Handler**: `SuperadminBranchesOverviewCommandController.create` → `SuperadminBranchesOverviewBranchCreateService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `BranchCreateRequestSchema` (superadmin-branches-overview-branch-create-request.dto.ts): `name`, `code`, `libraryId`, `city`, `address`, `capacity`, `shifts`, `managerName`, `managerPhone`, `managerEmail`, `openingDate`, `workingHours`, `weeklyHolidays`, `status`, `allowedModules`
  - `SuperadminBranchesOverviewBranchCreateRequestDto` (superadmin-branches-overview-branch-create-request.dto.ts): fields not statically extractable
  - `SuperadminBranchesOverviewCommandResponseDto` (superadmin-branches-overview-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/superadmin/branches/close`
- **Handler**: `SuperadminBranchesOverviewCommandController.closeSafely` → `SuperadminBranchesOverviewBranchCloseService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `BranchCloseRequestSchema` (superadmin-branches-overview-branch-close-request.dto.ts): `branchId`, `outstandingBooks`, `memberDuesMinor`, `closureNotes`
  - `SuperadminBranchesOverviewBranchCloseRequestDto` (superadmin-branches-overview-branch-close-request.dto.ts): fields not statically extractable
  - `SuperadminBranchesOverviewCommandResponseDto` (superadmin-branches-overview-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `POST /api/v1/superadmin/branches/transfer-manager`
- **Handler**: `SuperadminBranchesOverviewCommandController.transferManager` → `SuperadminBranchesOverviewManagerTransferService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `ManagerTransferRequestSchema` (superadmin-branches-overview-manager-transfer-request.dto.ts): `branchId`, `newManagerName`, `newManagerEmail`, `newManagerPhone`, `reason`
  - `SuperadminBranchesOverviewManagerTransferRequestDto` (superadmin-branches-overview-manager-transfer-request.dto.ts): fields not statically extractable
  - `SuperadminBranchesOverviewCommandResponseDto` (superadmin-branches-overview-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/superadmin/branches`
- **Handler**: `SuperadminBranchesOverviewQueryController.list` → `SuperadminBranchesOverviewBranchDirectoryQueryService.listRag()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `BranchDirectoryFilterSchema` (superadmin-branches-overview-filter.dto.ts): `page`, `limit`, `libraryId`, `status`, `search`, `sortBy`, `sortOrder`, `format`
  - `SuperadminBranchesOverviewFilterDto` (superadmin-branches-overview-filter.dto.ts): fields not statically extractable
  - `SuperadminBranchesOverviewBranchDirectoryResponseDto` (superadmin-branches-overview-branch-directory-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `BRANCHES.BRANCH.CREATED`
- Constant: `BRANCH_CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `BRANCHES.BRANCH.UPDATED`
- Constant: `BRANCH_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `BRANCHES.BRANCH.STATUS_CHANGED`
- Constant: `BRANCH_STATUS_CHANGED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `BRANCHES.BRANCH.CLOSED`
- Constant: `BRANCH_CLOSED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `BRANCHES.BRANCH.RESTORED`
- Constant: `BRANCH_RESTORED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `BRANCHES.MANAGER.TRANSFERRED`
- Constant: `MANAGER_TRANSFERRED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
