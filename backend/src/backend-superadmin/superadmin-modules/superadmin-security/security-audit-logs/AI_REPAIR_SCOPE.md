# AI Repair Scope & Boundary Contract: security-audit-logs

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`:
  1. `SuperadminJwtAuthGuard`
  2. `SuperadminRolesGuard`
  3. `SuperadminCurrentUserDecorator`
  4. `SuperadminValidationPipe`
  5. `SuperadminResponseInterceptor`

## 3. Host Verification Commands (Deferred to Host Runtime if Runner Unavailable — Rule 113)
- Compile unit via `tsc --noEmit` (strict, `NodeNext`)
- Execute unit tests: `audit-logs-tests/unit/superadmin-security-audit-logs-use-cases.test.ts`
- Execute live read-only PostgreSQL integration test: `audit-logs-tests/integration/superadmin-security-audit-logs-pg-readonly.integration.test.ts`
- Verify with the 8-State Mock Catalog in `audit-logs-tests/fixtures/superadmin-security-audit-logs-mock-scenarios.ts`
