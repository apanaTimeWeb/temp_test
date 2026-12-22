# AI Repair Scope & Boundary Contract: settings-branding

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/**`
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
- `SETTINGS.BRANDING.UPDATED`
- Host registration in `src/core/event-registry.constants.ts` is pending (shared file outside module scope).

## 4. Verification Commands
- Compiled unit tests: `branding-tests/unit/superadmin-settings-branding-use-cases.test.ts`
- Conditional schema test (from source): `branding-tests/unit/superadmin-settings-branding-branding-settings-conditional.test.ts`
- Read-only live PostgreSQL integration test: `branding-tests/integration/superadmin-settings-branding-pg-readonly.integration.test.ts`
- 8-state mock catalog: `branding-tests/fixtures/superadmin-settings-branding-mock-scenarios.ts`
