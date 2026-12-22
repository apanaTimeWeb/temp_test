# AI Repair Scope & Boundary Contract: security-password-policy

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/**`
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
- `SECURITY.PASSWORD_POLICY.UPDATED`
- Host registration in `src/core/event-registry.constants.ts` is pending (shared file outside module scope).

## 4. Verification Commands
- Compiled unit tests: `password-policy-tests/unit/superadmin-security-password-policy-use-cases.test.ts`
- Conditional schema test (from source): `password-policy-tests/unit/superadmin-security-password-policy-conditional-schema.test.ts`
- Read-only live PostgreSQL integration test: `password-policy-tests/integration/superadmin-security-password-policy-pg-readonly.integration.test.ts`
- 8-state mock catalog: `password-policy-tests/fixtures/superadmin-security-password-policy-mock-scenarios.ts`
