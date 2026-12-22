# AI Repair Scope & Boundary Contract: analytics-security-reports

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/**`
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
- Fresh standalone TypeScript compile check via scratch `tsconfig.unit03.json` (`npx tsc -p <scratch-tsconfig>`)
- Unit tests against freshly compiled scratch dist (`node --import <loader> --test security-reports-tests/unit/*.spec.js`)
- Live read-only PostgreSQL integration check (`node --env-file=.env --test security-reports-tests/integration/superadmin-analytics-security-reports-postgres.integration.test.mjs`)
- Host SQL parity check (`npm run test:sql-parity`)
- 8-state mock catalog: `security-reports-tests/fixtures/superadmin-analytics-security-reports-mock-scenarios.ts`
