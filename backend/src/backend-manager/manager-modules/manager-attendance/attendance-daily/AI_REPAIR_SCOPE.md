# AI Repair Scope & Boundary Contract: attendance-daily

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-attendance/attendance-daily/**`
- Do NOT rewrite applied migration `daily-migrations/1796600000020-ManagerAttendanceDaily-CreateTable.ts`.
- Do NOT edit `backend-admin/`, `src/core/`, `manager-core/`, sibling submodules, or frontend files.

## 2. Consumed Core Contracts (Budget 7/7)
Declared in `contracts/required-core-contracts.json`:
1. `TenantContext`
2. `ApiResponse`
3. `PaginationMeta`
4. `AuthGuard`
5. `IdempotencyInterceptor`
6. `EventPublisher`
7. `AuditLogger`

## 3. Verification Commands
- TypeScript: `npx tsc -p <scratch/tsconfig.unit07.json> --noEmit`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-tests/unit/manager-attendance-daily.spec.ts`
- Live read-only PG: `node --env-file=.env --test src/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-tests/unit/manager-attendance-daily-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
- 8-state fixture catalog: `daily-tests/fixtures/manager-attendance-daily-mock-scenarios.ts`
