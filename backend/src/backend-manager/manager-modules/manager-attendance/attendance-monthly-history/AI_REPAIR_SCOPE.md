# AI Repair Scope & Boundary Contract: attendance-monthly-history

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/**`
- Pure read-only query submodule; zero writes, zero entity/migration DDL.

## 2. Consumed Core Contracts (Budget 5/7)
Declared in `contracts/required-core-contracts.json`:
1. `TenantContext`
2. `ApiResponse`
3. `PaginationMeta`
4. `AuthGuard`
5. `DatabaseConnection`

## 3. Verification Commands
- TypeScript: `npx tsc -p <scratch/tsconfig.unit08.json> --noEmit`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-tests/unit/manager-attendance-monthly-history.spec.ts`
- Live read-only PG: `node --env-file=.env --test src/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-tests/unit/manager-attendance-monthly-history-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
- 8-state fixture catalog: `monthly-history-tests/fixtures/manager-attendance-monthly-history-mock-scenarios.ts`
