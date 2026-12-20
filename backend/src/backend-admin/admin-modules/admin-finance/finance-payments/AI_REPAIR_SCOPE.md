# AI Repair Scope & Boundary Contract: finance-payments

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-finance/finance-payments/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (7/7 slots):
  1. `JwtAuthGuard` (`@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js`)
  2. `RolesGuard` (`@/backend-admin/admin-core/admin-guards/admin-roles.guard.js`)
  3. `AdminTenantScope` (`@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js`)
  4. `IdempotencyInterceptor` (`@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js`)
  5. `ApiSuccess` (`@/core/types/api-response.types.js`)
  6. `buildPaginationMeta` (`@/core/utils/pagination.utils.js`)
  7. `extractReturningRows` (`@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js`)

## 3. Host Verification Commands
- Isolated strict TypeScript compile (`tsconfig.unit14.json`)
- Compiled unit suite (`node:test`) with `payments-tests/fixtures/admin-finance-payments-mock-scenarios.ts`
- Live PostgreSQL transactional `BEGIN ... ROLLBACK` verification against `admin_payments`, `ledger_entries`, `admin_members`, `audit_logs`, and `outbox_events`
- Repo SQL parity check: `npm run test:sql-parity`
