# AI Repair Scope & Boundary Contract: lockers-matrix

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-lockers/lockers-matrix/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`7/7` host contracts):
  `JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows`.

## 3. Emitted Outbox Events (Rule 50)
- `LOCKER.CREATED`
- `LOCKER.BULK_CREATED`
- `LOCKER.UPDATED`
- `LOCKER.POLICY_UPDATED`

## 4. Verification Notes
- Applied migrations `1796500000014-AdminLockersMatrix-CreateTable.ts` and `1796500000032-AdminLockersMatrix-CreatePolicyTable.ts` are kept untouched (Rule 24).
- Host-level follow-up: register `LOCKER.*` in `core/event-registry.constants.ts` and review duplicate live PG index (`IDX_adm_lockers_gym_branch_status` / `idx_adm_lockers_gym_branch_status`).
