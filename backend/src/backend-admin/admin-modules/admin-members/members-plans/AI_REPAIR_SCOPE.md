# AI Repair Scope & Boundary Contract: members-plans

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-members/members-plans/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`7/7`):
  - `AdminJwtAuthGuard`
  - `AdminRolesGuard`
  - `AdminIdempotencyInterceptor`
  - `normalize-pg-rows`
  - `pagination.utils`
  - `api-response.types`
  - `base-tenant.entity`

## 3. Emitted Events (Rule 50 Outbox)
- `ADMIN.MEMBERS_PLANS.CREATED`
- `ADMIN.MEMBERS_PLANS.UPDATED`
- `ADMIN.MEMBERS_PLANS.DELETED`
- `ADMIN.MEMBERS_PLANS.PRICING_RULES_UPDATED`

## 4. Verification Commands
- Isolated TS check: `npx tsc -p scratch/tsconfig.unit23.json`
- Compiled unit suite: `node --test` on `unit23-dist/.../admin-members-plans.spec.js`
- SQL parity check: `npm run test:sql-parity`
- Live PG rollback test against `public.admin_membership_plans`, `public.admin_library_pricing_rules`, `public.audit_logs`, `public.outbox_events`
