# Manager navigation-shell Backend Feature Specification (22 Sections)

## 1. Module Identity & Ownership
- Role: `manager` • Domain: `manager-navigation` • Submodule: `navigation-shell`
- Path: `backend/src/backend-manager/manager-modules/manager-navigation/navigation-shell/`
- NestJS Module: `ManagerNavigationShellModule` (`navigation-shell.module.ts`)

## 2. Business Purpose
Provides header notifications (list, mark single read, mark all read) and authenticated manager header profile metadata scoped to verified `libraryId`, `branchId`, and `actorId`.

## 3. Actors & Authorization
- Guards: `JwtAuthGuard`, `RolesGuard` (`ManagerRole.MANAGER`, `ManagerRole.BRANCH_MANAGER`, `ManagerRole.ADMIN`).
- Uses `resolveVerifiedBranchId(req, branchId)` to reject cross-branch query/header mismatches.

## 4. Multi-Tenant & Branch Isolation
- `public.admin_notifications` queries filter by `library_id = $1::uuid`, optional verified `branch_id`, and `deleted_at IS NULL`.
- `public.users` is a global auth table (no `library_id` column); branch label lookup filters `public.branches` / `public.libraries` by verified `library_id`.

## 5. Complete Route Map (4/4)
- `GET /api/v1/manager/navigation/notifications`
- `PATCH /api/v1/manager/navigation/notifications/:id/read`
- `POST /api/v1/manager/navigation/notifications/clear-all`
- `GET /api/v1/manager/navigation/profile`

## 6. DTO & Validation
- Route param `:id` validated with `ParseUUIDPipe`.
- Tenant/actor UUIDs validated strictly in service (`assertTenantUuid`, `assertActorUuid`).

## 7. Persistence & Live PostgreSQL Parity
- Reads/writes: `public.admin_notifications` (updates bump `revision = revision + 1`).
- Read-only joins/lookups: `public.branches`, `public.libraries`, `public.users`.

## 8. Concurrency & Locking
- Updates are atomic parameterized `UPDATE ... RETURNING id::text AS id` statements with TypeORM `[rows, count]` tuple unwrap.

## 9. Security & Secret Hygiene
- Zero fake fallback identities; returns `401` on missing tenant/actor UUID and `404` when notification or user row is missing.

## 10. Cache Invalidation
- No local cache; reads reflect live PostgreSQL rows immediately.

## 11. Audit & Events
- Header read-receipt updates are lightweight UI flags (`is_read`); no domain outbox events emitted.

## 12. Idempotency
- Both mutation routes apply `IdempotencyInterceptor` and declare `Idempotency-Key` Swagger headers.

## 13. Error Handling
- Uses NestJS `HttpStatus.*`, `UnauthorizedException`, `NotFoundException`, and `ServiceUnavailableException` with dotted codes (`MANAGER.NAVIGATION.*`, `AUTH.*`).

## 14. AI / RAG Projection
- Navigation shell endpoints serve chrome UI state only (`?format=rag` not applicable).

## 15. Response Envelope
- Returns `ApiSuccess<T>` (`success: true`, `message`, `data`, `requestId`, `statusCode`).

## 16. File Decomposition & Hygiene
- Controller: `110L` (≤200L), Service: `226L` (≤300L), Module: `14L` (≤100L). Zero `any`, zero `console.*`, zero barrels.

## 17. External Host Contracts (Budget = 6/7)
- Declared in `contracts/required-core-contracts.json` (`JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `resolveVerifiedBranchId`, `IdempotencyInterceptor`, `TypeORM DataSource`).

## 18. Serialization
- Parameterized SQL only; timestamps normalized to ISO strings.

## 19. Observability
- Propagates `req.requestId` (fallback `randomUUID()`) in every response envelope.

## 20. Test Harness
- Unit test suite: `navigation-shell-tests/unit/manager-navigation-shell.spec.ts`.

## 21. Verification
- Verified via Unit 31 (`FE_TSC=0`, `FE_ESLINT=0`, `FE_VITEST=0`, `BE_UNIT=0`, `BE_TX=0`, `BE_TSC=0`).

## 22. Open Notes
- Documentation & portability contracts backfilled during Manager post-37 read-only sweep remediation.
