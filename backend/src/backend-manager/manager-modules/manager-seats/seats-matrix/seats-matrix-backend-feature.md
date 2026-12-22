# Manager seats-matrix Backend Feature Specification (22 Sections)

## 1. Module Identity & Ownership
- Role: `manager` • Domain: `manager-seats` • Submodule: `seats-matrix`
- Path: `backend/src/backend-manager/manager-modules/manager-seats/seats-matrix/`
- NestJS Module: `SeatsMatrixModule` (`seats-matrix.module.ts`)

## 2. Business Purpose
Provides visual study seat matrix reads, active seat/shift/locker allocation lists, eligible candidate lookup, seat creation, allocation/transfer, mutual swap/relocation, maintenance updates, and seat release inside a single tenant library and branch.

## 3. Actors & Authorization
- Guards: `JwtAuthGuard`, `RolesGuard` (`ManagerRole.MANAGER`, `ManagerRole.BRANCH_MANAGER`, `ManagerRole.ADMIN`).
- Actor fields (`actorId`, `actorBranchId`, `actorRole`, `requestId`) come from verified JWT/tenant context (`req.tenantContext` / `req.user`).
- Branch-scoped actors attempting cross-branch reads, allocations, updates, releases, or swaps receive `403 FORBIDDEN`.

## 4. Multi-Tenant & Branch Isolation
- Every query filters `library_id = $1::uuid AND deleted_at IS NULL`.
- All joins (`admin_members`, `admin_shifts`, `admin_lockers`) include `branch_id` predicates.
- `assertBranchBelongsToLibrary` validates explicit `branchId` against `public.branches` (`404` if missing).
- `swapSeats` verifies both seats belong to the same branch (`403` otherwise).

## 5. Complete Route Map (8/8)
- `GET /api/v1/manager/seats/matrix`
- `GET /api/v1/manager/seats/matrix/allocations`
- `GET /api/v1/manager/seats/matrix/candidates`
- `POST /api/v1/manager/seats/matrix`
- `POST /api/v1/manager/seats/matrix/allocate`
- `POST /api/v1/manager/seats/matrix/swap`
- `PATCH /api/v1/manager/seats/matrix/:seatId`
- `PATCH /api/v1/manager/seats/matrix/:seatId/release`

## 6. DTO Validation & Sanitization
- HTML tags and ASCII control chars stripped via `cleanInputString` / `sanitizeMatText`.
- Non-v4-locked `@IsUUID()` and `new ParseUUIDPipe()` accept all valid UUID versions.
- `reason` capped at `120` chars to match live PG `manager_seat_allocation_history.reason varchar(120)`.
- `seatCode <= 32`, `wing <= 64`, `maintenanceNote <= 255`, `shiftName <= 80`, `durationDays: 1..3650`.

## 7. Persistence & Live PostgreSQL Parity
- Reads/writes `public.admin_seats`, `public.admin_members`, `public.admin_shifts`, `public.admin_lockers`, `public.manager_seat_allocation_history`, `public.libraries`, `public.branches`, `public.admin_branch_settings`, `public.audit_logs`, `public.outbox_events`.
- Explicit enum casts: `::public.admin_seats_status_enum`, `::public.admin_members_status_enum`, `::public.manager_seat_allocation_history_status_enum`.
- Fixed ghost `'TRANSFERRED'` crash: live enum only allows `ACTIVE | COMPLETED | RELEASED`. Transitions now use `'COMPLETED'`.
- `ADR-001` note: `manager_seat_allocation_history` has no `revision` column; `admin_seats` and `admin_members` have `revision: int4` and are incremented (`revision = revision + 1`) on every mutation.

## 8. Concurrency & Locking
- All seat and member mutations run inside `ds.transaction((em) => ...)` with `SELECT ... FOR UPDATE`.
- `swapSeats` locks both seats with `ORDER BY id ASC FOR UPDATE` to prevent deadlocks.

## 9. Tenant Business Date & Timezone
- `resolveTenantBusinessDate()` reads `public.libraries.timezone` (fallback `Asia/Kolkata`) and formats `YYYY-MM-DD`.
- Used in `is_expiring`, `valid_from`, `days_left`, `occupied_from`, `occupied_till`, and `last_maintenance_date`.

## 10. Pagination & Deterministic Ordering
- Uses `buildPaginationMeta(total, page, limit)` (`totalPages = 0` when empty).
- Stable tie-breakers: `ORDER BY s.seat_code ASC, s.id ASC`, `ORDER BY s.seat_code ASC, m.id ASC`, `ORDER BY m.name ASC, m.id ASC`.

## 11. Audit Logging & Registered Outbox Events
- Every mutation inserts a redacted `public.audit_logs` row atomically inside the same transaction.
- Outbox events use registered keys from `src/core/event-registry.constants.ts`: `ADMIN.SEATS_MATRIX.{SEAT_CREATED, SEAT_ALLOCATED, SEAT_VACATED, SHIFT_UPDATED, STATUS_UPDATED}` and `ADMIN.MEMBERS_DIRECTORY.UPDATED`.

## 12. Idempotency
- All 5 mutation endpoints apply `IdempotencyInterceptor` and declare `Idempotency-Key` Swagger header.
- Shared `manager-core` interceptor caveats remain tracked externally.

## 13. Error Handling & Localization
- Typed exceptions with dotted `errorCode` (`MANAGER.SEATS_MATRIX.*`): `400`, `403`, `404`, `409`, `503`, `500`.
- `runMatOp` maps PG `23505 -> 409`, `22P02/22001/23503 -> 400`.
- EN/HI Roman Hinglish locale JSONs maintain 1:1 key parity (6 errors, 8 messages, 0 Devanagari).

## 14. AI / RAG Projection
- `?format=rag` on `GET /` and `GET /allocations` preserves response envelope (`format: 'rag'`) and strips `student`, `studentName`, `smartId`, `memberCode`, `phone`, `email`, `libraryId`, and secrets.

## 15. Candidate Lookup Privacy Scope
- `GET /candidates` returns `phone` only on the authenticated manager JSON endpoint to preserve the active frontend assignment contract (`manager_seats_matrix.api.ts`).

## 16. File Decomposition & Hygiene
- All non-test TypeScript files are kept `<= 200` lines with `RESPONSIBILITY` + `FLOW` headers, zero `any`, zero `@ts-ignore`, zero `console.*`, zero `process.env`, zero barrel exports, and zero sibling imports.

## 17. External Host Contracts (Budget = 7/7)
- Declared in `contracts/required-core-contracts.json` with `offlineTestable: true`.

## 18. Security & Input Boundaries
- All SQL is parameterized (`$1..$N`); zero string interpolation of user input.
- No raw secret or PII values logged or persisted in `audit_logs`.

## 19. Observability & Correlation
- Propagates `requestId` from verified request context (or generated UUID) across responses, `audit_logs`, and `outbox_events`.

## 20. 8-State Mock Catalog & Test Harness
- `matrix-tests/fixtures/manager-seats-matrix-8states.fixture.ts`
- `matrix-tests/fixtures/manager-seats-matrix-mock-scenarios.ts`
- `matrix-tests/harness/manager-seats-matrix.harness.ts` & `seats-matrix.seed.ts`

## 21. Verification & Test Evidence
- Behavioral unit suite: `matrix-tests/unit/manager-seats-matrix.spec.ts`.
- Live read-only PG schema parity check: `matrix-tests/unit/manager-seats-matrix-live-readonly.integration.test.mjs`.
- Compile check via scratch `tsconfig.unit33.json` and repo-level `npm run test:sql-parity`.

## 22. Open Risks & Shared Follow-Ups
- `ADR-001` / `02`: `admin_seats`, `admin_members`, `manager_seat_allocation_history` absent from read-only `data-architecture-registry.json`.
- **ADR-002 (Unit 34 P0 `releaseSeat()` Tuple Unwrap Fixed & `library_os_test` Drift — 2026-12-21)**: `ManagerSeatsMatrixRepository.releaseSeat()` previously treated TypeORM's `UPDATE public.admin_members ... RETURNING id` `[rows, affectedCount]` tuple as a flat array, causing `m.id = undefined` and PG `23502` (`outbox_events.aggregate_id` NOT NULL / HTTP `500`) on every occupied seat release. Fixed with explicit tuple unwrap + unit regression test + live PG TX verification. `library_os_test` has `text` drift on `admin_branch_settings.status`, `admin_members.{fee_status,status}`, and `admin_seats.status` (`manager_seat_allocation_history` enum matches 1:1); TX tests align those 4 columns strictly inside rolled-back `BEGIN ... ROLLBACK` transactions.
- Shared `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host `outbox_events` relay worker, global exception filter / HTTP write E2E, and CI scanners remain outside unit writable scope.
