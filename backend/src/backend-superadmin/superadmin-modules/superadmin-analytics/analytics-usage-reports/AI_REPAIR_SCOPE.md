# AI Repair Scope & Boundary Contract: analytics-usage-reports

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/**`
- Strictly prohibited from creating or modifying files outside this folder without explicit authorization.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (7 / 7 slots):
  1. `SuperadminJwtAuthGuard`
  2. `SuperadminRolesGuard`
  3. `SuperadminIdempotencyInterceptor`
  4. `SuperadminCurrentUserDecorator`
  5. `SuperadminValidationPipe`
  6. `SuperadminResponseInterceptor`
  7. `DataSource` (injected via `@InjectDataSource()` from `@nestjs/typeorm`)

## 3. Verification Commands
- Fresh standalone TypeScript compile check via scratch `tsconfig.unit04.json`
- Unit tests against freshly compiled scratch dist (`usage-reports-tests/unit/*.spec.js`)
- Live read-only PostgreSQL integration test (`usage-reports-tests/integration/superadmin-analytics-usage-reports-postgres.integration.test.mjs`)
- Host SQL parity check (`npm run test:sql-parity`)
- 8-state mock catalog: `usage-reports-tests/fixtures/superadmin-analytics-usage-reports-mock-scenarios.ts`
