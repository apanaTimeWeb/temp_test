# AI Repair Scope & Boundary Contract: finance-security-deposits

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-finance/finance-security-deposits/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`7/7` host contracts):
  `JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows`.

## 3. Emitted Outbox Events (Rule 50)
- `FINANCE.SECURITY_DEPOSIT.CREATED`
- `FINANCE.SECURITY_DEPOSIT.SETTLED`

## 4. Verification Notes
- Applied migration `1796500000013-AdminFinanceSecurityDeposits-CreateTable.ts` is kept untouched (Rule 24).
- Host-level follow-up: register `FINANCE.SECURITY_DEPOSIT.*` in `core/event-registry.constants.ts` and review duplicate live PG index (`IDX_adm_sec_dep_gym_status` / `idx_adm_sec_dep_gym_status`).
