# AI Repair Scope & Boundary Contract: navigation-shell

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`:
  1. SuperadminJwtAuthGuard
  2. SuperadminRolesGuard
  3. SuperadminIdempotencyInterceptor
  4. SuperadminCurrentUserDecorator
  5. SuperadminValidationPipe
  6. SuperadminResponseInterceptor

## 3. Verification
- Strict TypeScript compile, unit tests, live read-only PostgreSQL test, and `npm run test:sql-parity`.
- Verify with the 8-State Mock Catalog in `navigation-shell-tests/fixtures/superadmin-navigation-shell-mock-scenarios.ts`.
