# AI Repair Scope & Boundary Contract: data-import-migration

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`:
  1. SuperadminJwtAuthGuard
  2. SuperadminRolesGuard
  3. SuperadminIdempotencyInterceptor
  4. SuperadminCurrentUserDecorator
  5. SuperadminValidationPipe
  6. SuperadminResponseInterceptor
  7. DataSource

## 3. Emitted Outbox Domain Events (Canonical Rule 50)
- `IMPORT.BATCH.VALIDATED` (pending host `src/core/event-registry.constants.ts` registration)
- `IMPORT.BATCH.COMMITTED` (pending host `src/core/event-registry.constants.ts` registration)
- `IMPORT.BATCH.ROLLED_BACK` (pending host `src/core/event-registry.constants.ts` registration)

## 4. Verification Commands
- Fresh compile: `npx tsc -p <scratch>/tsconfig.unit15.json`
- Unit tests: `node --test` on all 4 compiled unit test suites
- Read-only PG integration test: `node --test` on `superadmin-import-migration-pg.integration.test.js`
- SQL parity check: `npm run test:sql-parity`
