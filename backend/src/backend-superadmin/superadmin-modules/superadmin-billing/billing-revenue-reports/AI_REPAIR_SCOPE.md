# AI Repair Scope & Boundary Contract: billing-revenue-reports

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/**`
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

## 3. Known Ownership Finding (Rule 0A.2 / Rule 38)
- `WriteRepository.applyLateFee` currently updates `public.superadmin_billing_invoices_records` directly (table owned by sibling `billing-invoices`). Moving this write behind an approved owner workflow contract/endpoint in `billing-invoices` requires cross-module coordination.

## 4. Verification Commands
- Fresh standalone TypeScript compile check via scratch `tsconfig.unit06.json`
- Unit tests against freshly compiled scratch dist (`outstanding-revenue-reports-tests/unit/*.{spec,test}.js`)
- Live read-only PostgreSQL test (`outstanding-revenue-reports-tests/integration/superadmin-billing-outstanding-revenue-reports-postgres.integration.test.mjs`)
- Host SQL parity check (`npm run test:sql-parity`)
