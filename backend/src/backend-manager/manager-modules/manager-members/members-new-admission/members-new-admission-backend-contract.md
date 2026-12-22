# Manager members-new-admission Frozen API & Event Contract

Base path: `/api/v1/manager/members/new-admission` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints (4/4)

### 1. `GET /api/v1/manager/members/new-admission/branch-context`
- **Handler**: `ManagerMembersNewAdmissionQueryController.getBranchContext` -> `ManagerMembersNewAdmissionService.getBranchContext()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_MEMBERS_READ`
- **Behavior**: Honors JWT `actorBranchId` (`404` if not in library); otherwise falls back to `admin_branch_settings` then `branches` (`ORDER BY created_at ASC, id ASC`).

### 2. `GET /api/v1/manager/members/new-admission/options`
- **Handler**: `ManagerMembersNewAdmissionQueryController.getOptions` -> `ManagerMembersNewAdmissionService.getOptions()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_MEMBERS_READ`
- **Query DTO**: `ManagerNewAdmissionOptionsQueryDto` (`branchId` UUID, `format?` in `json|rag`)
- **Behavior**: Cross-branch `403`, missing branch `404`; returns active plans, active branch shifts, `FREE` seats, `FREE` lockers, active referrers, locker policy (all money fields `::bigint::text` safe parsed), and pricing rules with explicit PG enum casts and deterministic `, id ASC` ordering. `?format=rag` preserves canonical envelope and strips PII (`referrers`, `name`, `phone`, `email`, `libraryId`, secrets).

### 3. `GET /api/v1/manager/members/new-admission/coupons/validate`
- **Handler**: `ManagerMembersNewAdmissionQueryController.validateCoupon` -> `ManagerMembersNewAdmissionService.validateCoupon()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_MEMBERS_READ`
- **Query DTO**: `ManagerNewAdmissionValidateCouponQueryDto` (`code` 1..40, `branchId?` UUID, `amountMinor?` 0..1e9)
- **Behavior**: Cross-branch `403`, missing branch `404`, tenant `businessDate` expiry check (`valid_until < $3::date`), exact `BigInt` discount calculation (`FLAT` / `PERCENT`).

### 4. `POST /api/v1/manager/members/new-admission`
- **Handler**: `ManagerMembersNewAdmissionCommandController.admitMember` -> `ManagerMembersNewAdmissionService.admitMember()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`, `rateLimitTier = MANAGER_MEMBERS_WRITE`
- **Body DTO**: `CreateManagerNewAdmissionDto` (`gender <= 24`, `department <= 80`, strict uppercase `paymentMode` in `CASH|UPI|CARD|BANK`, calendar-date validated `dob`/`promiseDueDate`, sanitized strings)
- **Behavior**: Status `201`, cross-branch `403`, verifies active plan, active branch shift, locks seat & optional locker (`FOR UPDATE`, `409` if occupied) & enquiry (`403` cross-branch), branch-scoped referrer lookup, optional coupon lock + `used_count + 1` + `revision + 1`, tenant `businessDate` + UTC duration math, `BigInt` minor amounts, explicit PG enum casts, `revision + 1` on `admin_seats`/`admin_lockers`/`admin_coupons`/`admin_enquiries`, `RCP-ADM-YYYYMMDD-XXXXXX`, atomic `audit_logs` + registered outbox events.

## Registered Emitted Domain Events (`src/core/event-registry.constants.ts`)
- `ADMIN.MEMBERS_DIRECTORY.CREATED` (line 161)
- `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED` (line 172)
- `ADMIN.LOCKERS_MATRIX.UPDATED` (line 158, when locker allotted)
- `FINANCE.PAYMENT.CREATED` (line 223)
- `FINANCE.SECURITY_DEPOSIT.CREATED` (line 229, when deposit > 0)
- `MEMBER.COUPON.UPDATED` (line 233, when coupon applied)
- `MEMBER.ENQUIRY.STATUS_UPDATED` (line 236, when enquiry converted)

## Consumed Events
None declared.
