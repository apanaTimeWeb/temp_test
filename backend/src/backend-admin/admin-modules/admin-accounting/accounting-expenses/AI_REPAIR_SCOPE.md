# AI Repair Scope & Boundary Contract: accounting-expenses

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-accounting/accounting-expenses/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`7/7` slots):
  1. `TenantContext`, 2. `ApiResponse<T>`, 3. `AuthGuard`, 4. `RolesGuard`, 5. `IdempotencyInterceptor`, 6. `BaseBranchScopedEntity`, 7. `EventOutboxTable` (`public.outbox_events`).

## 3. Emitted Events (Register in Host `src/core/event-registry.constants.ts`)
- `ACCOUNTING.EXPENSE.CREATED` (v1)
- `ACCOUNTING.EXPENSE.APPROVED` (v1)
- `ACCOUNTING.EXPENSE.REJECTED` (v1)
- `ACCOUNTING.EXPENSE.DELETED` (v1)

## 4. Verification Commands
- Compile check: `npx tsc --noEmit` (strict, `NodeNext`)
- SQL parity audit: `npm run test:sql-parity`
- Unit tests: `expenses-tests/unit/admin-accounting-expenses.spec.ts`
- Mock scenario catalog: `expenses-tests/fixtures/admin-accounting-expenses-mock-scenarios.ts` (8 states)
