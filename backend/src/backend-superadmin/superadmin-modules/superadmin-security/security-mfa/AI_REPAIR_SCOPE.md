# AI Repair Scope & Boundary Contract: security-mfa

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/**`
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
- `SECURITY.MFA.UPDATED`
- `SECURITY.MFA.RECOVERY_REGENERATED`
- `SECURITY.MFA.TEST_AUTH_CHALLENGED`
- Host registration in `src/core/event-registry.constants.ts` is pending (shared file outside module scope).

## 4. Verification Commands
- Compiled unit tests: `mfa-tests/unit/superadmin-security-mfa-use-cases.test.ts`
- Conditional schema test (from source): `mfa-tests/unit/superadmin-security-mfa-conditional-schema.test.ts`
- Read-only live PostgreSQL integration test: `mfa-tests/integration/superadmin-security-mfa-pg-readonly.integration.test.ts`
- 8-state mock catalog: `mfa-tests/fixtures/superadmin-security-mfa-mock-scenarios.ts`
