# AI Repair Scope & Boundary Contract: attendance-qr-scanner

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/**`
- Do NOT edit `attendance-daily/`, `backend-admin/`, `src/core/`, `manager-core/`, or frontend files.

## 2. Consumed Core Contracts (Budget 6/7)
Declared in `contracts/required-core-contracts.json`:
1. `TenantContext`
2. `ApiResponse`
3. `PaginationMeta`
4. `AuthGuard`
5. `IdempotencyInterceptor`
6. `AuditLogger`

## 3. Verification Commands
- TypeScript: `npx tsc -p <scratch/tsconfig.unit09.json> --noEmit`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-tests/unit/manager-attendance-qr-scanner.spec.ts`
- Live read-only PG: `node --env-file=.env --test src/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-tests/unit/manager-attendance-qr-scanner-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
- 8-state fixture catalog: `qr-scanner-tests/fixtures/manager-attendance-qr-scanner-mock-scenarios.ts`
