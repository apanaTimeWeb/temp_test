# AI Repair Scope & Boundary Contract: settings-branches

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-settings/settings-branches/**`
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
- `ADMIN.SETTINGS_BRANCHES.UPDATED`

## 4. Verification Commands
- Isolated TS check: `npx tsc -p scratch/tsconfig.unit26.json`
- Compiled unit suite: `node --test` on `unit26-dist/.../admin-settings-branches.spec.js`
- SQL parity check: `npm run test:sql-parity`
- Live PG rollback test against `public.admin_branch_settings`, `public.audit_logs`, `public.outbox_events`
