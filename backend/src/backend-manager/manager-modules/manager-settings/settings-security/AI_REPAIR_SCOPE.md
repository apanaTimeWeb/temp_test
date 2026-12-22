# AI Repair Scope & Boundary Contract: settings-security

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-settings/settings-security/**`
- Strictly prohibited from modifying files outside this folder without explicit approval.

## 2. Consumed Core Contracts (Budget = 7/7)
- Declared in `contracts/required-core-contracts.json`:
  - `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `CoreAuthorizationContextService`, `PaginationQueryDto`, `TypeORM DataSource`

## 3. Registered Emitted Events (`src/core/event-registry.constants.ts`)
- `ADMIN.SETTINGS_SECURITY.POLICY_UPDATED`
- `ADMIN.SETTINGS_SECURITY.SESSION_REVOKED`
- `ADMIN.SETTINGS_SECURITY.OTHER_SESSIONS_REVOKED`
- `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED`

## 4. Verification Commands
- Compile: `npx tsc --noEmit -p <scratch>/tsconfig.unit36.json`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-settings/settings-security/security-tests/unit/manager-settings-security.spec.ts`
- Live read-only PG parity: `node --env-file=.env --test src/backend-manager/manager-modules/manager-settings/settings-security/security-tests/unit/manager-settings-security-live-readonly.integration.test.mjs`
- SQL parity audit: `npm run test:sql-parity`
