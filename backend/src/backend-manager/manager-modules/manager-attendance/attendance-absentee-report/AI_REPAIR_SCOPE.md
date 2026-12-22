# AI Repair Scope & Boundary Contract: attendance-absentee-report

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/**`
- Do NOT edit `attendance-daily/`, `backend-admin/`, `src/core/`, `manager-core/`, or frontend files.

## 2. Consumed Core Contracts (Budget 7/7)
Declared in `contracts/required-core-contracts.json`:
1. `TenantContext`
2. `ApiResponse`
3. `PaginationMeta`
4. `AuthGuard`
5. `IdempotencyInterceptor`
6. `EventPublisher`
7. `AuditLogger`

## 3. Registered Outbox Events
- `COMMUNICATION.NOTIFICATION.DISPATCHED` (`src/core/event-registry.constants.ts`)

## 4. Verification Commands
- TypeScript: `npx tsc -p <scratch/tsconfig.unit06.json> --noEmit`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-tests/unit/manager-attendance-absentee-report.spec.ts`
- Live read-only PG: `node --env-file=.env --test src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-tests/unit/manager-attendance-absentee-report-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
- 8-state fixture catalog: `absentee-report-tests/fixtures/manager-attendance-absentee-report-mock-scenarios.ts`
