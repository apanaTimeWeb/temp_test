# AI Repair Scope & Boundary Contract: members-coupons

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-members/members-coupons/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`7/7` host contracts):
  `JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows`.

## 3. Emitted Outbox Events (Rule 50)
- `MEMBER.COUPON.CREATED`
- `MEMBER.COUPON.UPDATED`
- `MEMBER.COUPON.DELETED`

## 4. Verification Notes
- Applied migrations `1796500000016-AdminMembersCoupons-CreateTable.ts` and `1796500000034-AdminMembersCoupons-PartialUniqueActiveCode.ts` are kept untouched (Rule 24).
- Host-level follow-up: register `MEMBER.COUPON.*` in `core/event-registry.constants.ts` and review duplicate live PG index (`IDX_adm_coupons_gym_status` / `idx_adm_coupons_gym_status`).
