# AI Repair Scope & Boundary Contract: billing-transactions-ledger

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`7/7`):
  1. `SuperadminJwtAuthGuard`
  2. `SuperadminRolesGuard`
  3. `SuperadminIdempotencyInterceptor` (declared by host budget; read-only GET endpoint)
  4. `SuperadminCurrentUserDecorator`
  5. `SuperadminValidationPipe`
  6. `SuperadminResponseInterceptor`
  7. `DataSource`

## 3. Ownership Boundary Note (Rule 0A.2)
- Read-only projection queries sibling-owned `public.superadmin_billing_invoices_records` (same `MASTER_DB`, owner: `billing-invoices`).
- Zero sibling `@Module`, service, repository, DTO, or helper imports; zero writes/DDL to sibling tables.

## 4. Verification Commands
- Fresh scratch TypeScript compile (`strict: true`, `NodeNext`): `npx tsc -p <scratch>/tsconfig.unit07.json`
- Unit tests (compiled + ESM alias loader): `node --import <loader> --test <unit07-dist>/.../transactions-ledger-tests/unit/*.js`
- Read-only PostgreSQL integration test: `node --test transactions-ledger-tests/integration/superadmin-billing-transactions-ledger-postgres.integration.test.mjs`
- SQL parity check: `npm run test:sql-parity`
- Verify with the 8-State Mock Catalog in `transactions-ledger-tests/fixtures/superadmin-billing-transactions-ledger-mock-scenarios.ts`
