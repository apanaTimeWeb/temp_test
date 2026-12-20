# AI Repair Scope & Boundary Contract: billing-invoices

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/**`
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

## 3. Known Mandatory Structural Follow-Up (Rule 0I)
- This folder currently houses **2 separate NestJS `@Module`s** (`BillingInvoicesModule` + `AccountingFinancialLedgerModule`, `64` non-test `.ts` source files after mapper extraction). Splitting `AccountingFinancialLedgerModule` into its own sibling folder requires updating 3 files outside this scope (`superadmin-billing.module.ts`, `master-runtime-migrations.registry.ts`, `master-superadmin-schema.registry.ts`).
- Sibling table coupling: `billing-revenue-reports` directly reads/writes `public.superadmin_billing_invoices_records`, and `billing-transactions` reads it (to be reviewed in Units 06 & 07).

## 4. Verification Commands
- Fresh standalone TypeScript compile check via scratch `tsconfig.unit05.json`
- Unit tests against freshly compiled scratch dist (`invoices-tests/unit/*.{spec,test}.js`, `financial-ledger-tests/unit/*.test.js`)
- Live read-only PostgreSQL integration test (`invoices-tests/integration/superadmin-billing-invoices-live-readonly.integration.test.mjs`)
- Host SQL parity check (`npm run test:sql-parity`)
