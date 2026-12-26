# AI Repair Scope & Boundary Contract: dashboard-overview

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-dashboard/dashboard-overview/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (6/7 slots):
  1. `JwtAuthGuard` (`@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js`)
  2. `RolesGuard` (`@/backend-admin/admin-core/admin-guards/admin-roles.guard.js`)
  3. `AdminTenantScope` (`@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js`)
  4. `ApiSuccess` (`@/core/types/api-response.types.js`)

  5. `CoreFeatureEntitlementGuard` (core feature governance)
  6. `RequireFeature` (core feature metadata)

## 3. Host Verification Commands
- Isolated strict TypeScript compile (`tsconfig.unit11.json`)
- Compiled unit suite (`node:test`) with `overview-tests/fixtures/admin-dashboard-overview-mock-scenarios.ts`
- Live PostgreSQL `BEGIN READ ONLY ... ROLLBACK` verification against tenant-scoped read tables
- Repo SQL parity check: `npm run test:sql-parity`
