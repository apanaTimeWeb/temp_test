# Manager members-referral-bonus Frozen API & Event Contract

Base path: `/api/v1/manager/members/referral-bonus` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/members/referral-bonus`
- **Handler**: `ManagerMembersReferralBonusCommandController.createReferralBonus` → `ManagerMembersReferralBonusService.createReferralBonus()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerReferralBonusListQueryDto` (manager-members-referral-bonus.dto.ts): `branchId`
  - `CreateManagerReferralBonusDto` (manager-members-referral-bonus.dto.ts): fields not statically extractable
  - `ApproveManagerReferralBonusDto` (manager-members-referral-bonus.dto.ts): `redeemAmountMinor`, `method`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/manager/members/referral-bonus/:id/approve`
- **Handler**: `ManagerMembersReferralBonusCommandController.approveReferralBonus` → `ManagerMembersReferralBonusService.approveReferralBonus()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerReferralBonusListQueryDto` (manager-members-referral-bonus.dto.ts): `branchId`
  - `CreateManagerReferralBonusDto` (manager-members-referral-bonus.dto.ts): fields not statically extractable
  - `ApproveManagerReferralBonusDto` (manager-members-referral-bonus.dto.ts): `redeemAmountMinor`, `method`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/members/referral-bonus`
- **Handler**: `ManagerMembersReferralBonusQueryController.listReferrals` → `ManagerMembersReferralBonusService.listReferrals()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerReferralBonusListQueryDto` (manager-members-referral-bonus.dto.ts): `branchId`
  - `CreateManagerReferralBonusDto` (manager-members-referral-bonus.dto.ts): fields not statically extractable
  - `ApproveManagerReferralBonusDto` (manager-members-referral-bonus.dto.ts): `redeemAmountMinor`, `method`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/members/referral-bonus/export-csv`
- **Handler**: `ManagerMembersReferralBonusQueryController.exportCsv` → `ManagerMembersReferralBonusService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerReferralBonusListQueryDto` (manager-members-referral-bonus.dto.ts): `branchId`
  - `CreateManagerReferralBonusDto` (manager-members-referral-bonus.dto.ts): fields not statically extractable
  - `ApproveManagerReferralBonusDto` (manager-members-referral-bonus.dto.ts): `redeemAmountMinor`, `method`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.members.referral_bonus.created`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.members.referral_bonus.approved`
- Constant: `APPROVED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
