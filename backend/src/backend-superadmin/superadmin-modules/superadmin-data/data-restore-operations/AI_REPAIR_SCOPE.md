# AI Repair Scope & Boundary Contract: data-restore-operations

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/**`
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
- `RESTORE.OPERATION.REQUESTED` (pending host `src/core/event-registry.constants.ts` registration)
- `RESTORE.SANDBOX_DRILL.TRIGGERED` (pending host `src/core/event-registry.constants.ts` registration)
- `RESTORE.SNAPSHOT.CHECKSUM_VERIFIED` (pending host `src/core/event-registry.constants.ts` registration)

## 4. Known Sibling-Write Debt (Tracked in Checklist)
- `markChecksumVerifiedAsync` updates `public.superadmin_backup_operations_records.verification_status` directly; target refactor should route via owner command contract or outbox event.

## 5. Verification Commands
- Fresh compile: `npx tsc -p <scratch>/tsconfig.unit17.json`
- Unit tests: `node --test` on all 3 compiled unit test suites
- Read-only PG integration test: `node --test` on `superadmin-restore-operations-pg.integration.test.js`
- SQL parity check: `npm run test:sql-parity`
