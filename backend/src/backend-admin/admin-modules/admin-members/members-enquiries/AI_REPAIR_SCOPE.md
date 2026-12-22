# AI Repair Scope & Boundary Contract: members-enquiries

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-members/members-enquiries/**`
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
- `MEMBER.ENQUIRY.CREATED`
- `MEMBER.ENQUIRY.STATUS_UPDATED`
- `MEMBER.ENQUIRY.FOLLOW_UP_ADDED`

## 4. Verification Commands
- Isolated TS check: `npx tsc -p scratch/tsconfig.unit22.json`
- Compiled unit suite: `node --test` on `unit22-dist/.../admin-members-enquiries.spec.js`
- SQL parity check: `npm run test:sql-parity`
- Live PG rollback test against `public.admin_enquiries`, `public.admin_enquiry_follow_ups`, `public.audit_logs`, `public.outbox_events`
