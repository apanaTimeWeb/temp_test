# AI Repair Scope & Boundary Contract: data-overview

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-overview/**`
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
- `DATA_OVERVIEW.QUICK_BACKUP.QUEUED` (pending host `src/core/event-registry.constants.ts` registration)
- `DATA_OVERVIEW.RESTORE_DRILL.EXECUTED` (pending host `src/core/event-registry.constants.ts` registration)

## 4. Known Sibling-Write Debt (Tracked in Checklist)
- Direct writes to `public.superadmin_backup_operations_records` and `public.superadmin_restore_operations_records` exist for live FE cockpit compatibility; target migration should route via owner command contracts or outbox events.

## 5. Verification Commands
- Fresh compile: `npx tsc -p <scratch>/tsconfig.unit16.json`
- Unit tests: `node --test` on `overview-tests/unit/superadmin-data-resilience-overview-contract.test.js` and `posture-tests/unit/superadmin-data-resilience-posture.spec.js`
- Read-only PG integration test: `node --test` on `posture-tests/superadmin-data-resilience-pg.integration.test.js`
- SQL parity check: `npm run test:sql-parity`
