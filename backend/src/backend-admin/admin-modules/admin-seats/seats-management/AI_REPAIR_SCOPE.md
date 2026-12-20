# AI Repair Scope & Boundary Contract: seats-management

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-seats/seats-management/**`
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
- `ADMIN.SEATS_MANAGEMENT.CREATED`
- `ADMIN.SEATS_MANAGEMENT.UPDATED`
- `ADMIN.SEATS_MANAGEMENT.DELETED`

## 4. Verification Commands
- Isolated TS check: `npx tsc -p scratch/tsconfig.unit24.json`
- Compiled unit suite: `node --test` on `unit24-dist/.../admin-seats-management.spec.js`
- SQL parity check: `npm run test:sql-parity`
- Live PG rollback test against `public.admin_seats`, `public.audit_logs`, `public.outbox_events`
