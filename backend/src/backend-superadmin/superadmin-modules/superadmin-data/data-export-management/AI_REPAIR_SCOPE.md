# AI Repair Scope & Boundary Contract: data-export-management

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`7/7`):
  1. `SuperadminJwtAuthGuard`
  2. `SuperadminRolesGuard`
  3. `SuperadminIdempotencyInterceptor`
  4. `SuperadminCurrentUserDecorator`
  5. `SuperadminValidationPipe`
  6. `SuperadminResponseInterceptor`
  7. `DataSource`

## 3. Verification Commands
- Fresh compile check: `npx tsc -p <scratch>/tsconfig.unit14.json`
- Unit & live read-only PG tests: `node --test <compiled unit14 test js files>`
- SQL parity check: `npm run test:sql-parity`
- Notes:
  - `management-tests/fixtures/` and `management-tests/harness/` are not yet provisioned (`mockCatalogImplemented: false`).
  - `1796477600002-SuperadminExportManagement-CreateConditionalTransfer.ts` remains unregistered conditional DDL.
  - Emitted outbox events (`EXPORT.JOB.QUEUED`, `EXPORT.JOB.CANCELLED`) are pending registration in host `src/core/event-registry.constants.ts`.
