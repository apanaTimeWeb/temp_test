# AI Repair Scope & Boundary Contract: data-backup-operations

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/**`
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
- Fresh compile check: `npx tsc -p <scratch>/tsconfig.unit13.json`
- Unit & live read-only PG tests: `node --test <compiled unit13 test js files>`
- SQL parity check: `npm run test:sql-parity`
- Notes:
  - `operations-tests/fixtures/` and `operations-tests/harness/` are not yet provisioned (`mockCatalogImplemented: false`).
  - `SuperadminBackupOperationsTenantSnapshotReadRepository` and migration `1796477500001` remain unregistered conditional resilience artifacts.
  - Emitted outbox events (`BACKUP.*`) are pending registration in host `src/core/event-registry.constants.ts`.
