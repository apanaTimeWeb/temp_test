# Manager members-id-card-generator Frozen API & Event Contract

Base path: `/api/v1/manager/members/id-cards` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/members/id-cards`
- **Handler**: `ManagerMembersIdCardGeneratorCommandController.generateCard` → `ManagerMembersIdCardGeneratorService.generateCard()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerIdCardListQueryDto` (manager-members-id-card-generator.dto.ts): `branchId`, `memberId`
  - `GenerateManagerIdCardDto` (manager-members-id-card-generator.dto.ts): `templateCode`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/manager/members/id-cards/:id/print`
- **Handler**: `ManagerMembersIdCardGeneratorCommandController.recordPrint` → `ManagerMembersIdCardGeneratorService.recordPrint()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerIdCardListQueryDto` (manager-members-id-card-generator.dto.ts): `branchId`, `memberId`
  - `GenerateManagerIdCardDto` (manager-members-id-card-generator.dto.ts): `templateCode`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/members/id-cards`
- **Handler**: `ManagerMembersIdCardGeneratorQueryController.listIdCards` → `ManagerMembersIdCardGeneratorService.listIdCards()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerIdCardListQueryDto` (manager-members-id-card-generator.dto.ts): `branchId`, `memberId`
  - `GenerateManagerIdCardDto` (manager-members-id-card-generator.dto.ts): `templateCode`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.members.id_card.generated`
- Constant: `GENERATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.members.id_card.printed`
- Constant: `PRINTED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
