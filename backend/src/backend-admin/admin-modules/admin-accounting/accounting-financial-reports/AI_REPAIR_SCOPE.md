# AI Repair Scope & Boundary Contract: accounting-financial-reports

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`4/7` slots):
  1. `TenantContext`, 2. `ApiResponse<T>`, 3. `AuthGuard`, 4. `RolesGuard`.

## 3. Verification Commands
- Compile check: `npx tsc --noEmit` (strict, `NodeNext`)
- SQL parity audit: `npm run test:sql-parity`
- Unit tests: `financial-reports-tests/unit/admin-accounting-financial-reports.spec.ts`
- Mock scenario catalog: `financial-reports-tests/fixtures/admin-accounting-financial-reports-mock-scenarios.ts` (8 states)
