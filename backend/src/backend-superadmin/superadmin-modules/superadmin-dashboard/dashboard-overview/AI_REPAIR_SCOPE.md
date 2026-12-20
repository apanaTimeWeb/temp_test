# AI Repair Scope & Boundary Contract: dashboard-overview

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`7/7`):
  1. `SuperadminJwtAuthGuard`
  2. `SuperadminRolesGuard`
  3. `SuperadminIdempotencyInterceptor` (declared by host budget; read-only GET endpoint)
  4. `SuperadminCurrentUserDecorator`
  5. `SuperadminValidationPipe`
  6. `SuperadminResponseInterceptor`
  7. `DataSource`

## 3. Ownership Boundary Note (Rule 0A.2)
- Read-only executive dashboard performing same-DB aggregate SELECTs on `libraries`, `branches`, `branch_manager_assignments`, `role_user_assignments`, `roles`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `superadmin_support_tickets`, `superadmin_billing_invoices`, `user_sessions`, `user_login_attempts`, `users`, and `audit_logs`. Zero writes/DDL/sibling imports.

## 4. Verification Commands
- Fresh scratch TypeScript compile (`strict: true`, `NodeNext`): `npx tsc -p <scratch>/tsconfig.unit11.json`
- Unit tests (compiled + ESM alias loader): `node --import <loader> --test <unit11-dist>/.../overview-tests/unit/*.js`
- Live read-only PG test: `node --test overview-tests/integration/superadmin-dashboard-overview-live-readonly.integration.test.mjs`
- SQL parity audit: `npm run test:sql-parity`
