# AI Repair Scope & Boundary Contract: assets-maintenance

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-manager/manager-modules/manager-assets/assets-maintenance/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
Declared in `contracts/required-core-contracts.json`:
1. `TenantContext` (JWT verified `libraryId`, `branchId`, `actorId`)
2. `ApiResponse` (`ApiSuccess<T>` / `ApiFailure` discriminated union)
3. `PaginationMeta` (`buildPaginationMeta`, `PaginationQueryDto`)
4. `AuthGuard` (`JwtAuthGuard`, `RolesGuard`, `@Roles`)
5. `IdempotencyInterceptor` (`Idempotency-Key` header on `POST /` & `PATCH :id/status`)
6. `EventPublisher` (transactional `public.outbox_events`)
7. `AuditLogger` (transactional `public.audit_logs`)

## 3. Host Verification Commands
- Unit test suite: `npx tsx --test src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-tests/unit/manager-assets-maintenance.spec.ts`
- Live read-only PostgreSQL test: `node --env-file=.env --test src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-tests/unit/manager-assets-maintenance-live-readonly.integration.test.mjs`
- SQL parity audit: `npm run test:sql-parity`
- Strict compile check: `npx tsc --noEmit` (host `tsconfig.json` / unit tsconfig)
- 8-state mock catalog: `maintenance-tests/fixtures/manager-assets-maintenance-mock-scenarios.ts`
