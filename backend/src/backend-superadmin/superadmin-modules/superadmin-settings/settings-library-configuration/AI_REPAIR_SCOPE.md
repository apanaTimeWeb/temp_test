# AI Repair Scope & Boundary Contract: settings-library-configuration

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/**`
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
- `SETTINGS.LIBRARY_CONFIG.UPDATED`
- Host registration in `src/core/event-registry.constants.ts` is pending (shared file outside module scope).

## 4. Verification Commands
- Compiled unit tests: `library-configuration-tests/unit/superadmin-settings-library-configuration-use-cases.test.ts`
- Conditional schema test (from source): `library-configuration-tests/unit/superadmin-settings-library-configuration-library-configuration-default-conditional.test.ts`
- Read-only live PostgreSQL integration test: `library-configuration-tests/integration/superadmin-settings-library-configuration-pg-readonly.integration.test.ts`
- 8-state mock catalog: `library-configuration-tests/fixtures/superadmin-settings-library-configuration-mock-scenarios.ts`
