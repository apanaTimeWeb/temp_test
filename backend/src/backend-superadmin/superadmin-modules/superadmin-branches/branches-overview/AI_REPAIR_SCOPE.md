# AI Repair Scope & Boundary Contract: branches-overview

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/**`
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

## 3. Structural Notes (Rule 0I & Rule 0A.2)
- Non-test `.ts` source files: `50` (`>25`, flagged for future split across `superadmin-branches.module.ts`, `master-runtime-migrations.registry.ts`, `master-superadmin-schema.registry.ts`).
- Owns `branches` and `branch_manager_assignments`. Same-DB read-only joins touch `libraries`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, and `users`.

## 4. Verification Commands
- Fresh scratch TypeScript compile (`strict: true`, `NodeNext`): `npx tsc -p <scratch>/tsconfig.unit08.json`
- Unit tests (compiled + ESM alias loader): `node --import <loader> --test <unit08-dist>/.../overview-tests/unit/*.js`
- Offline schema & read-only PG tests: `node --test overview-tests/unit/superadmin-branches-overview-schema.test.mjs overview-tests/integration/superadmin-branches-overview-live-readonly.integration.test.mjs`
- SQL parity audit: `npm run test:sql-parity`
- Disposable tenant DDL test (opt-in only): `LIBRARY_TEST_ALLOW_DDL=YES_I_CREATED_A_DISPOSABLE_DB`
