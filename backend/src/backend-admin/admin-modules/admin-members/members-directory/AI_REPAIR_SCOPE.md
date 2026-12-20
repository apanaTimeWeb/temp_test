# AI Repair Scope & Boundary Contract: members-directory

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-members/members-directory/**`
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
- `MEMBER.CREATED`
- `MEMBER.UPDATED`
- `MEMBER.WAIVER_GRANTED`
- `MEMBER.DELETED`

## 4. Verification Commands
- Isolated TS check: `npx tsc -p scratch/tsconfig.unit21.json`
- Compiled unit suite: `node --test` on `unit21-dist/.../admin-members-directory.spec.js`
- SQL parity check: `npm run test:sql-parity`
- Live PG rollback test against `public.admin_members`, `public.admin_member_waivers`, `public.ledger_entries`, `public.audit_logs`, `public.outbox_events`
