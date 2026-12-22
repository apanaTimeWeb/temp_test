# AI Repair Scope & Boundary Contract: analytics-platform-reports

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/**`
- Strictly prohibited from creating or modifying files outside this folder without explicit owner scope approval.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`:
  1. `SuperadminJwtAuthGuard`
  2. `SuperadminRolesGuard`
  3. `SuperadminIdempotencyInterceptor`
  4. `SuperadminCurrentUserDecorator`
  5. `SuperadminValidationPipe`
  6. `SuperadminResponseInterceptor`
  7. `TypeOrmDataSource`

## 3. Host Verification Commands
- Compile check: `cd backend && npm run typecheck` (or `npm run typecheck:all`)
- Build persistence: `cd backend && npm run build:persistence`
- Unit tests (fresh compiled): run `superadmin-analytics-platform-reports-query-workflows.spec.js`, `superadmin-analytics-platform-reports-command-workflows.spec.js`, `superadmin-analytics-platform-reports-use-cases.test.js`
- Read-only live PostgreSQL test: `cd backend && node --env-file=.env --test src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-tests/integration/superadmin-analytics-platform-reports-postgres.integration.test.mjs` (with `@/` loader)
- SQL schema parity & WET audit: `cd backend && npm run test:sql-parity && npm run audit:wet-source`
- 8-State Mock Catalog: `platform-reports-tests/fixtures/superadmin-analytics-platform-reports-mock-scenarios.ts`
