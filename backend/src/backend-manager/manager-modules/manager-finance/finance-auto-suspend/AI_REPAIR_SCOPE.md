# AI Repair Scope & Boundary Contract: finance-auto-suspend

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-finance/finance-auto-suspend/**`
- Zero sibling module imports.

## 2. Consumed Core Contracts (7 / 7 Budget)
1. `JwtAuthGuard`
2. `RolesGuard`
3. `Roles` / `ManagerRole`
4. `ManagerTenantId` / `ManagerTenantContext`
5. `IdempotencyInterceptor`
6. `PaginationQueryDto`
7. `buildPaginationMeta`

Registered events (`src/core/event-registry.constants.ts`):
- `FINANCE.AUTO_SUSPEND.EXECUTED`
- `FINANCE.AUTO_SUSPEND.MEMBER_RESTORED`

## 3. Verification Commands
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-tests/unit/manager-finance-auto-suspend.spec.ts`
- Live read-only PG test: `node --env-file=.env --test src/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-tests/unit/manager-finance-auto-suspend-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
- TypeScript check: `npx tsc --noEmit` (or scoped unit `tsconfig.json`)
