# Manager members-group-admission Frozen API & Event Contract

Base path: `/api/v1/manager/members/group-admission` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints (5/5)

### 1. `GET /api/v1/manager/members/group-admission`
- **Handler**: `ManagerMembersGroupAdmissionQueryController.listGroups` -> `ManagerMembersGroupAdmissionService.listGroups()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_MEMBERS_READ`
- **Query DTO**: `ManagerGroupAdmissionListQueryDto` (`branchId?` UUID, `page?`, `limit?` max 100, `format?` in `json|rag`)
- **Behavior**: Branch-scoped (`403` on cross-branch, `404` if branch not in library), branch-scoped shift subquery, `ORDER BY g.created_at DESC, g.id DESC`, `buildPaginationMeta` (`totalPages = 0` when empty), `?format=rag` preserves canonical envelope and strips PII (`coordinatorName`, `coordinatorPhone`, `members`, `phone`, `email`, `libraryId`, secrets).

### 2. `GET /api/v1/manager/members/group-admission/branch-context`
- **Handler**: `ManagerMembersGroupAdmissionQueryController.getBranchContext` -> `ManagerMembersGroupAdmissionService.getBranchContext()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_MEMBERS_READ`
- **Behavior**: Honors JWT `actorBranchId` (verified in library, else `404`); otherwise falls back to `admin_branch_settings` then `branches` (`ORDER BY created_at ASC, id ASC`).

### 3. `GET /api/v1/manager/members/group-admission/options`
- **Handler**: `ManagerMembersGroupAdmissionQueryController.getOptions` -> `ManagerMembersGroupAdmissionService.getGroupOptions()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_MEMBERS_READ`
- **Behavior**: Branch-scoped (`403` cross-branch, `404` missing branch); returns active plans (`price_minor::bigint::text` safe parsed), active shifts (`active = true`), and `FREE` seats with explicit PG enum casts and deterministic `, id ASC` ordering.

### 4. `GET /api/v1/manager/members/group-admission/:id`
- **Handler**: `ManagerMembersGroupAdmissionQueryController.getGroupById` -> `ManagerMembersGroupAdmissionService.getGroupById()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_MEMBERS_READ`
- **Params**: `id` (`ParseUUIDPipe()` non-v4-locked)
- **Behavior**: Returns batch detail + enrolled branch-scoped members (`ORDER BY created_at ASC, id ASC`); `404` if missing, `403` on cross-branch.

### 5. `POST /api/v1/manager/members/group-admission`
- **Handler**: `ManagerMembersGroupAdmissionCommandController.createGroupAdmission` -> `ManagerMembersGroupAdmissionService.createGroupAdmission()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (via `IdempotencyInterceptor`), `rateLimitTier = MANAGER_MEMBERS_WRITE`
- **Body DTO**: `CreateManagerGroupAdmissionDto` (`branchId`, `groupName` <=120, `organizationName?` <=160, `coordinatorName` <=120, `coordinatorPhone` 10-digit `[6-9]`, `planId`, `discountMinor?` 0..1e9, `amountPaidMinor` 1..1e9, `paymentMode` in `CASH|UPI|CARD|BANK`, `members` 1..100 items with `fullName`, `phone`, `email?`, `shiftId`, `seatId`, `lockerId?`)
- **Behavior**: Status `201`, cross-branch `403`, verifies active plan & active branch shifts (`404`), locks seats & optional lockers `FOR UPDATE`, rejects duplicate `seatId`/`lockerId`/`phone` and non-`FREE` seats/lockers (`409`), uses tenant `businessDate` + UTC duration math, splits `amountPaidMinor` with `BigInt` (`share + remainder` to member 0 so total reconciles exactly), occupies seats & lockers with `revision = revision + 1`, writes `manager_seat_allocation_history`, `manager_member_subscriptions`, `admin_payments` (`RCP-GRP-YYYYMMDD-XXXXXX`), redacted `audit_logs`, and registered outbox events atomically.

## Registered Emitted Domain Events (`src/core/event-registry.constants.ts`)
- `ADMIN.MEMBERS_DIRECTORY.CREATED` (line 161)
- `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED` (line 172)
- `ADMIN.LOCKERS_MATRIX.UPDATED` (line 158, when locker assigned)
- `FINANCE.PAYMENT.CREATED` (line 223)

## Consumed Events
None declared.
