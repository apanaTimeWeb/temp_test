# AI Repair Scope & Boundary Contract: dashboard-overview

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-overview/**`
- Pure read-only aggregation module; zero writes, zero sibling module imports.

## 2. Consumed Core Contracts (5 / 7 Budget)
1. `JwtAuthGuard`
2. `RolesGuard`
3. `Roles` / `ManagerRole`
4. `ManagerTenantId` / `ManagerTenantContext`
5. `PaginationQueryDto`

## 3. Verification Commands
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-tests/unit/manager-dashboard-overview.spec.ts`
- Live read-only PG test: `node --env-file=.env --test src/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-tests/unit/manager-dashboard-overview-live-readonly.integration.test.mjs`
- SQL parity: `npm run test:sql-parity`
- TypeScript check: `npx tsc --noEmit` (or scoped unit `tsconfig.json`)
