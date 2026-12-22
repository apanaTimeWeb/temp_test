# AI Repair Scope & Boundary Contract: analytics-billing-reports

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/**`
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
- Compile check (persistence/full): `cd backend && npm run typecheck` (or `npm run typecheck:all`)
- Build persistence: `cd backend && npm run build:persistence`
- Unit tests (compiled dist): `cd backend && node --import ./src/core/runtime/register-dist-alias.mjs --test dist/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-tests/unit/*.spec.js` (or via `npx tsx --test` on `.spec.ts`)
- Read-only PostgreSQL integration test: `cd backend && node --import ./src/core/runtime/register-dist-alias.mjs --env-file=.env --test src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-tests/integration/superadmin-analytics-billing-reports-postgres.integration.test.mjs`
- SQL schema parity & WET audit: `cd backend && npm run test:sql-parity && npm run audit:wet-source`
- 8-State Mock Catalog: `billing-reports-tests/fixtures/superadmin-analytics-billing-reports-mock-scenarios.ts`
