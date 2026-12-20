# AI Repair Scope & Boundary Contract: seats-matrix

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-seats/seats-matrix/**`
- Strictly prohibited from creating or modifying files outside this folder without explicit scope approval.

## 2. Consumed Core Contracts (Budget = 7/7)
- Declared in `contracts/required-core-contracts.json`:
  - `JwtAuthGuard`
  - `RolesGuard`
  - `ManagerTenantId`
  - `IdempotencyInterceptor`
  - `PaginationQueryDto`
  - `buildPaginationMeta`
  - `TypeORM DataSource`

## 3. Registered Emitted Events (`src/core/event-registry.constants.ts`)
- `ADMIN.SEATS_MATRIX.SEAT_CREATED`
- `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`
- `ADMIN.SEATS_MATRIX.SEAT_VACATED`
- `ADMIN.SEATS_MATRIX.SHIFT_UPDATED`
- `ADMIN.SEATS_MATRIX.STATUS_UPDATED`
- `ADMIN.MEMBERS_DIRECTORY.UPDATED`

## 4. Verification Commands
- Compile check: `npx tsc --noEmit -p <scratch>/tsconfig.unit33.json`
- Behavioral unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-tests/unit/manager-seats-matrix.spec.ts`
- Live read-only PostgreSQL parity test: `node --env-file=.env --test src/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-tests/unit/manager-seats-matrix-live-readonly.integration.test.mjs`
- SQL parity audit: `npm run test:sql-parity`
- Verify with the 8-State Mock Catalog in `matrix-tests/fixtures/manager-seats-matrix-mock-scenarios.ts`.
