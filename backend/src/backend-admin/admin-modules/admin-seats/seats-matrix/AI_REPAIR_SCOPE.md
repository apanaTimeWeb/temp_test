# AI Repair Scope & Boundary Contract: seats-matrix

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-seats/seats-matrix/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`7/7`):
  - `AdminJwtAuthGuard`
  - `AdminRolesGuard`
  - `AdminIdempotencyInterceptor`
  - `normalize-pg-rows`
  - `pagination.utils`
  - `api-response.types`
  - `base-branch-scoped.entity`

## 3. Emitted Events (Rule 50 Outbox)
- `ADMIN.SEATS_MATRIX.SEAT_CREATED`
- `ADMIN.SEATS_MATRIX.STATUS_UPDATED`
- `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`
- `ADMIN.SEATS_MATRIX.SEAT_VACATED`
- `ADMIN.SEATS_MATRIX.SHIFT_UPDATED`

## 4. Verification Commands
- Isolated TS check: `npx tsc -p scratch/tsconfig.unit25.json`
- Compiled unit suite: `node --test` on `unit25-dist/.../admin-seats-matrix.spec.js`
- SQL parity check: `npm run test:sql-parity`
- Live PG rollback test against `public.admin_seats`, `public.admin_members`, `public.admin_lockers`, `public.audit_logs`, `public.outbox_events`
