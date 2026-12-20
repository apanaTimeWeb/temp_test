# AI Repair Scope & Boundary Contract: plans-pricing-catalog

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/**`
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
- Execute unit tests via `node --test` (use-cases, read, write, schema, and dist-based boundary/activation/composition/runtime tests)
- Execute live read-only PostgreSQL integration test: `pricing-catalog-tests/integration/superadmin-plans-pricing-catalog-pg-readonly.integration.test.ts`
- Verify with the 8-State Mock Catalog in `pricing-catalog-tests/fixtures/superadmin-plans-pricing-catalog-mock-scenarios.ts`
