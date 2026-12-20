# AI Repair Scope & Boundary Contract: security-active-sessions

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`:
  1. `SuperadminJwtAuthGuard`
  2. `SuperadminRolesGuard`
  3. `SuperadminIdempotencyInterceptor`
  4. `SuperadminCurrentUserDecorator`
  5. `SuperadminValidationPipe`
  6. `SuperadminResponseInterceptor`
  7. `CoreAuthorizationContextService`

## 3. Host Verification Commands (Deferred to Host Runtime if Runner Unavailable — Rule 113)
- Compile unit via `tsc --noEmit` (strict, `NodeNext`)
- Execute unit tests: `active-sessions-tests/unit/superadmin-security-active-sessions-use-cases.test.ts`
- Execute live read-only PostgreSQL integration test: `active-sessions-tests/integration/superadmin-security-active-sessions-pg-readonly.integration.test.ts`
- Verify with the 8-State Mock Catalog in `active-sessions-tests/fixtures/superadmin-security-active-sessions-mock-scenarios.ts`
