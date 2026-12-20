# AI Repair Scope & Boundary Contract: settings-help-support

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/**`
- Strictly prohibited from modifying files outside this folder without explicit approval.

## 2. Consumed Core Contracts (Budget = 7/7)
- Declared in `contracts/required-core-contracts.json`:
  - `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource`

## 3. Registered Emitted Events (`src/core/event-registry.constants.ts`)
- `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED`

## 4. Verification Commands
- Compile: `npx tsc --noEmit -p <scratch>/tsconfig.unit35.json`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-tests/unit/manager-settings-help-support.spec.ts`
- Live read-only PG parity: `node --env-file=.env --test src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-tests/unit/manager-settings-help-support-live-readonly.integration.test.mjs`
- SQL parity audit: `npm run test:sql-parity`
