# AI Repair Scope & Boundary Contract: accounting-expenses

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-accounting/accounting-expenses/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
Declared in `contracts/required-core-contracts.json`:
1. `TenantContext` (JWT verified `libraryId`, `branchId`, `actorId`)
2. `ApiResponse` (`ApiSuccess<T>` / `ApiFailure` discriminated union)
3. `PaginationMeta` (`buildPaginationMeta`, `PaginationQueryDto`)
4. `AuthGuard` (`JwtAuthGuard`, `RolesGuard`, `@Roles`)
5. `IdempotencyInterceptor` (`Idempotency-Key` header on `POST /`)
6. `EventPublisher` (transactional `public.outbox_events`)
7. `AuditLogger` (transactional `public.audit_logs`)

## 3. Host Verification Commands
- Unit test suite: `npx tsx --test src/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-tests/unit/manager-accounting-expenses.spec.ts`
- Live read-only PostgreSQL test: `node --env-file=.env --test src/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-tests/unit/manager-accounting-expenses-live-readonly.integration.test.mjs`
- SQL parity audit: `npm run test:sql-parity`
- Strict compile check (sub-module): `npx tsc --noEmit` (host `tsconfig.json` / unit tsconfig)
- 8-state mock catalog: `expenses-tests/fixtures/manager-accounting-expenses-mock-scenarios.ts`
