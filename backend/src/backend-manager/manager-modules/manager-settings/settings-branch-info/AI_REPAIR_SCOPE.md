# AI Repair Scope & Boundary Contract: settings-branch-info

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-settings/settings-branch-info/**`
- Strictly prohibited from modifying files outside this folder without explicit approval.

## 2. Consumed Core Contracts (Budget = 7/7)
- Declared in `contracts/required-core-contracts.json`:
  - `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource`

## 3. Registered Emitted Events (`src/core/event-registry.constants.ts`)
- `ADMIN.SETTINGS_BRANCHES.UPDATED`

## 4. Verification Commands
- Compile: `npx tsc --noEmit -p <scratch>/tsconfig.unit34.json`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-tests/unit/manager-settings-branch-info.spec.ts`
- Live read-only PG parity: `node --env-file=.env --test src/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-tests/unit/manager-settings-branch-info-live-readonly.integration.test.mjs`
- SQL parity audit: `npm run test:sql-parity`
