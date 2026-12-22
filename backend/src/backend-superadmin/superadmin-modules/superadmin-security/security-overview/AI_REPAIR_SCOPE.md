# AI Repair Scope & Boundary Contract: security-overview

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-overview/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (6/7 used):
  1. SuperadminJwtAuthGuard
  2. SuperadminRolesGuard
  3. SuperadminIdempotencyInterceptor
  4. SuperadminCurrentUserDecorator
  5. SuperadminValidationPipe
  6. SuperadminResponseInterceptor

## 3. Emitted Events (Rule 50 Canonical 3-Segment)
- `SECURITY.OVERVIEW.ISOLATION_PROBE_EXECUTED`
- `SECURITY.OVERVIEW.IMPERSONATION_STARTED`
- Host registration in `src/core/event-registry.constants.ts` is pending (shared file outside module scope).

## 4. Verification Commands
- Compiled unit tests: `overview-tests/unit/superadmin-security-overview-use-cases.test.ts`
- Read-only live PostgreSQL integration test: `overview-tests/integration/superadmin-security-overview-pg-readonly.integration.test.ts`
- 8-state mock catalog: `overview-tests/fixtures/superadmin-security-overview-mock-scenarios.ts`
