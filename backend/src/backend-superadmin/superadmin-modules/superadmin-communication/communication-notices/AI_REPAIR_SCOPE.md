# AI Repair Scope & Boundary Contract: communication-notices

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/**`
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

## 3. Owned Persistence
- Runtime table: `public.superadmin_communication_notices_records` (`MASTER_DB`, soft-delete protected; no resurrection on `ON CONFLICT`).
- Conditional entities/migrations: `superadmin_communication_notices`, `superadmin_communication_notice_audiences`.
- Same-DB actor verification read: `public.users` (`deleted_at IS NULL`).

## 4. Verification Commands
- Fresh scratch TypeScript compile (`strict: true`, `NodeNext`): `npx tsc -p <scratch>/tsconfig.unit09.json`
- Unit tests (compiled + ESM alias loader): `node --import <loader> --test <unit09-dist>/.../notices-tests/unit/*.js`
- Offline conditional/persistence/runtime & live read-only PG tests: `node --test notices-tests/unit/*.mjs notices-tests/integration/superadmin-communication-notices-live-readonly.integration.test.mjs`
- SQL parity audit: `npm run test:sql-parity`
