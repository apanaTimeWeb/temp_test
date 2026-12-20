# AI Repair Scope & Boundary Contract: security-threats

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-threats/**`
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
- `SECURITY.THREATS.REPORTED`
- `SECURITY.THREATS.MITIGATED`
- `SECURITY.THREATS.REOPENED`
- Host registration in `src/core/event-registry.constants.ts` is pending (shared file outside module scope).

## 4. Verification Commands
- Compiled unit tests: `threats-tests/unit/superadmin-security-threats-use-cases.test.ts`
- Conditional schema test (from source): `threats-tests/unit/superadmin-security-threats-conditional-schema.test.ts`
- Read-only live PostgreSQL integration test: `threats-tests/integration/superadmin-security-threats-pg-readonly.integration.test.ts`
- 8-state mock catalog: `threats-tests/fixtures/superadmin-security-threats-mock-scenarios.ts`
