# AI Repair Scope & Boundary Contract: plans-promotions

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`:
  1. `CorePlatformJwtGuard`
  2. `CoreApiExceptionFilter`
  3. `CorePlatformRequestService`
  4. `CorePlatformCommandPolicyService`
  5. `CoreIdempotencyCommandService`
  6. `CoreResourceChangeOutboxRepository`
  7. `CoreAuditAppendRepository`

## 3. Host Verification Commands (Deferred to Host Runtime if Runner Unavailable — Rule 113)
- Compile unit via `tsc --noEmit` (strict, `NodeNext`)
- Execute unit tests via `node --test` (use-cases, read, write, search, redemption-conditional, schema, activation, command-composition, http-boundary, quote, invoice-quote, runtime-binding)
- Execute live read-only PostgreSQL integration test: `promotions-tests/integration/superadmin-plans-promotions-pg-readonly.integration.test.ts`
- Verify with the 8-State Mock Catalog in `promotions-tests/fixtures/superadmin-plans-promotions-mock-scenarios.ts`
