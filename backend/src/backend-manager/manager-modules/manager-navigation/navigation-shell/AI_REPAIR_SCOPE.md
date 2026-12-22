# AI Repair Scope & Boundary Contract: navigation-shell

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-navigation/navigation-shell/**`
- Strictly prohibited from modifying files outside this folder without explicit approval.

## 2. Consumed Core Contracts (Budget = 6/7)
- Declared in `contracts/required-core-contracts.json`:
  - `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `resolveVerifiedBranchId`, `IdempotencyInterceptor`, `TypeORM DataSource`

## 3. Verification Commands
- Unit tests: `npx tsx --test src/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-tests/unit/manager-navigation-shell.spec.ts`
- Compile: `npx tsc --noEmit`
