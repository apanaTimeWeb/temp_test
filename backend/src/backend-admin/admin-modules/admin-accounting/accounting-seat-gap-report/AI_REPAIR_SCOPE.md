# AI Repair Scope & Boundary Contract: accounting-seat-gap-report

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`4/7` slots):
  1. `TenantContext`, 2. `ApiResponse<T>`, 3. `AuthGuard`, 4. `RolesGuard`.

## 3. Verification Commands
- Compile check: `npx tsc --noEmit` (strict, `NodeNext`)
- SQL parity audit: `npm run test:sql-parity`
- Unit tests: `seat-gap-report-tests/unit/admin-accounting-seat-gap-report.spec.ts`
- Mock scenario catalog: `seat-gap-report-tests/fixtures/admin-accounting-seat-gap-report-mock-scenarios.ts` (8 states)
