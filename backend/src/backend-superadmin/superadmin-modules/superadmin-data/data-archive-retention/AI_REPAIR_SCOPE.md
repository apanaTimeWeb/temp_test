# AI Repair Scope & Boundary Contract: data-archive-retention

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/**`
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
- Fresh compile check: `npx tsc -p <scratch>/tsconfig.unit12.json`
- Unit & live read-only PG tests: `node --test <compiled unit12 test js files>`
- SQL parity check: `npm run test:sql-parity`
- Notes:
  - `retention-policy-tests/fixtures/` and `retention-policy-tests/harness/` are not yet provisioned (`mockCatalogImplemented: false`).
  - `SuperadminDataArchivalRetentionPolicyTenantArchiveReadRepository` and migration `1796477500003` remain unregistered conditional resilience artifacts.
  - Emitted outbox events (`DATA_ARCHIVAL.*`) are pending registration in host `src/core/event-registry.constants.ts`.
