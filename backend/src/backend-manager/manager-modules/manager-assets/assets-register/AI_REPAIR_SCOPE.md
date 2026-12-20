# AI Repair Scope & Boundary Contract: assets-register

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-assets/assets-register/**`
- Do NOT edit `backend-admin/`, `src/core/`, `manager-core/`, frontend files, or sibling `assets-maintenance/`.

## 2. Consumed Core Contracts (Budget 7/7)
Declared in `contracts/required-core-contracts.json`:
1. `TenantContext`
2. `ApiResponse`
3. `PaginationMeta`
4. `AuthGuard`
5. `IdempotencyInterceptor`
6. `EventPublisher`
7. `AuditLogger`

## 3. Registered Outbox Events
- `ASSETS.REGISTER.CREATED` (`src/core/event-registry.constants.ts`)
- `ASSETS.REGISTER.UPDATED` (`src/core/event-registry.constants.ts`)
- `ASSETS.REGISTER.DELETED` (`src/core/event-registry.constants.ts`)

## 4. Verification Commands
- TypeScript: `npx tsc -p <scratch/tsconfig.unit05.json> --noEmit`
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-assets/assets-register/register-tests/unit/manager-assets-register.spec.ts`
- Live read-only PG: `node --env-file=.env --test src/backend-manager/manager-modules/manager-assets/assets-register/register-tests/unit/manager-assets-register-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
- 8-state fixture catalog: `register-tests/fixtures/manager-assets-register-mock-scenarios.ts`
