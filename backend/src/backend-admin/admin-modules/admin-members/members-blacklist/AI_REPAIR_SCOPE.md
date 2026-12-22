# AI Repair Scope & Boundary Contract: members-blacklist

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-members/members-blacklist/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`7/7` host contracts):
  `JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows`.

## 3. Emitted Outbox Events (Rule 50)
- `MEMBER.BLACKLISTED`
- `MEMBER.BLACKLIST_REVOKED`

## 4. Verification Notes
- Applied migrations `1796500000015-AdminMembersBlacklist-CreateTable.ts` and `1796500000033-AdminMembersBlacklist-AddPardonColumns.ts` are kept untouched (Rule 24).
- Host-level follow-up: register `MEMBER.BLACKLISTED` / `MEMBER.BLACKLIST_REVOKED` in `core/event-registry.constants.ts` and review duplicate live PG index (`IDX_adm_blk_gym_phone` / `idx_adm_blk_gym_phone`).
