# Manager members-referral-bonus Frozen API & Event Contract

Base path: `/api/v1/manager/members/referral-bonus` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints (6/6)

### 1. `GET /api/v1/manager/members/referral-bonus`
- **Handler**: `ManagerMembersReferralBonusQueryController.listReferrals` -> `ManagerMembersReferralBonusService.listReferrals()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_MEMBERS_READ`
- **Query DTO**: `ManagerReferralBonusListQueryDto` (`branchId?`, `page?`, `limit?` max 100, `format?` in `json|rag`)
- **Behavior**: Branch-scoped (`403` cross-branch, `404` missing branch), branch-scoped joins (`m`, `v`), `ORDER BY r.created_at DESC, r.id DESC`, `buildPaginationMeta` (`totalPages = 0` empty), `?format=rag` preserves canonical envelope and strips PII (`referrer`, `referred`, `libraryId`, secrets).

### 2. `GET /api/v1/manager/members/referral-bonus/member-options`
- **Handler**: `ManagerMembersReferralBonusQueryController.listMemberOptions` -> `ManagerMembersReferralBonusService.listMemberOptions()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_MEMBERS_READ`
- **Behavior**: Branch-scoped (`403`/`404`), returns up to 200 members with branch-scoped seat join (`ORDER BY m.name ASC, m.id ASC`).

### 3. `GET /api/v1/manager/members/referral-bonus/export-csv`
- **Handler**: `ManagerMembersReferralBonusQueryController.exportCsv` -> `ManagerMembersReferralBonusService.exportCsv()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_MEMBERS_READ`
- **Behavior**: Branch-scoped (`403`/`404`), bounded `1000` rows, formula-injection safe (`escapeRefCsvCell`), tenant `businessDate` filename (`libraries.timezone`).

### 4. `POST /api/v1/manager/members/referral-bonus`
- **Handler**: `ManagerMembersReferralBonusCommandController.createReferralBonus` -> `ManagerMembersReferralBonusService.createReferralBonus()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`, `rateLimitTier = MANAGER_MEMBERS_WRITE`
- **Body DTO**: `CreateManagerReferralBonusDto` (`referrerMemberId` UUID, `referredMemberName` <=120 sanitized, `bonusMinor` 1..1e9)
- **Behavior**: Status `201`, locks member `FOR UPDATE`, cross-branch `403`, `BigInt` points rounding `(big + 50n) / 100n`, increments `admin_members.revision + 1`, writes redacted `audit_logs` (`REFERRAL_BONUS_CREATED`) + `FINANCE.REFERRAL.CREATED` + `ADMIN.MEMBERS_DIRECTORY.UPDATED`.

### 5. `PATCH /api/v1/manager/members/referral-bonus/:id/approve`
- **Handler**: `ManagerMembersReferralBonusCommandController.approveReferralBonus` -> `ManagerMembersReferralBonusService.approveReferralBonus()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`, `rateLimitTier = MANAGER_MEMBERS_WRITE`
- **Body DTO**: `ApproveManagerReferralBonusDto` (`redeemAmountMinor?`, `method?` <=32, `notes?` <=255)
- **Behavior**: Status `200`, locks referral `FOR UPDATE`, cross-branch `403`, `BigInt` balance check (`400` if zero or exceeded), explicit `::public.admin_referral_payout_vouchers_mode_enum` cast, bumps `admin_referrals.revision + 1`, writes redacted `audit_logs` (`REFERRAL_BONUS_APPROVED`) + `FINANCE.REFERRAL.VOUCHER_ISSUED`.

### 6. `DELETE /api/v1/manager/members/referral-bonus/:id`
- **Handler**: `ManagerMembersReferralBonusCommandController.deleteReferralBonus` -> `ManagerMembersReferralBonusService.deleteReferralBonus()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`, `rateLimitTier = MANAGER_MEMBERS_WRITE`
- **Behavior**: Status `200`, locks referral `FOR UPDATE`, cross-branch `403`, soft-deletes vouchers & referral with `revision = revision + 1`, writes redacted `audit_logs` (`REFERRAL_BONUS_DELETED`).

## Registered Emitted Domain Events (`src/core/event-registry.constants.ts`)
- `FINANCE.REFERRAL.CREATED` (line 225)
- `FINANCE.REFERRAL.VOUCHER_ISSUED` (line 226)
- `ADMIN.MEMBERS_DIRECTORY.UPDATED` (line 163)
- **Soft-delete note**: No `FINANCE.REFERRAL.DELETED` event is registered; delete records `audit_logs` only.

## Consumed Events
None declared.
