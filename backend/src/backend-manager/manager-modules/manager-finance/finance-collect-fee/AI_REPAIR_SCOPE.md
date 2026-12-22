# AI Repair Scope & Boundary Contract: finance-collect-fee

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-finance/finance-collect-fee/**`
- Strictly prohibited from importing sibling sub-modules or modifying unrelated files outside this folder.

## 2. Consumed Core Contracts (Budget = 7 / 7)
- Declared in `contracts/required-core-contracts.json` (`offlineTestable: true`, `mockCatalogImplemented: true`):
  1. `JwtAuthGuard`
  2. `RolesGuard`
  3. `Roles`
  4. `ManagerTenantId`
  5. `IdempotencyInterceptor`
  6. `PaginationQueryDto`
  7. `buildPaginationMeta`
- Registered emitted event: `FINANCE.PAYMENT.CREATED` (`src/core/event-registry.constants.ts:223`).

## 3. Verification Commands
- TypeScript check: `npx tsc -p scratch/tsconfig.unit17.json --noEmit`
- Unit suite: `npx tsx --test collect-fee-tests/unit/manager-finance-collect-fee.spec.ts`
- Live read-only PG check: `node --env-file=.env --test collect-fee-tests/unit/manager-finance-collect-fee-live-readonly.integration.test.mjs`
- SQL parity check: `npm run test:sql-parity`
