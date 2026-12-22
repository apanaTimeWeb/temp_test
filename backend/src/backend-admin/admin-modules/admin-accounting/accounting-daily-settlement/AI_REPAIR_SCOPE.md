# AI Repair Scope & Boundary Contract: accounting-daily-settlement

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`7/7` slots):
  1. `TenantContext` (`AdminTenantContext`, `resolveAuthorizedBranchId`)
  2. `ApiResponse<T>` (`ApiSuccess`, `ValidationErrorItem`, `PaginationQueryDto`, `buildPaginationMeta`)
  3. `AuthGuard` (`AdminCoreJwtAuthGuard`)
  4. `RolesGuard` (`AdminCoreRolesGuard`, `@Roles`)
  5. `IdempotencyInterceptor` (`AdminCoreIdempotencyInterceptor`)
  6. `BaseBranchScopedEntity` (shared ORM base entity)
  7. `EventOutboxTable` (`public.outbox_events` transactional outbox)

## 3. Emitted Events (Register in Host `src/core/event-registry.constants.ts`)
- `ACCOUNTING.DAILY_SETTLEMENT.CREATED` (v1)
- `ACCOUNTING.DAILY_SETTLEMENT.APPROVED` (v1)
- `ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED` (v1)

## 4. Verification Commands
- Compile check: `npx tsc --noEmit` (strict, `NodeNext`, zero errors)
- SQL parity audit: `npm run test:sql-parity`
- Unit tests: compile with `tsc` + run `node --test` on `daily-settlement-tests/unit/admin-accounting-daily-settlement.spec.ts`
- Mock scenario catalog: `daily-settlement-tests/fixtures/admin-accounting-daily-settlement-mock-scenarios.ts` (8 states)
