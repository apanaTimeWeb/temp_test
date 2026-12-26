---
feature: "admin-seats-matrix"
owner_role: "admin"
domain: "admin-seats"
module_version: "1.3.0"
api_contract_source: "seats-matrix-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin seats-matrix Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 7 HTTP route(s), 1 service file(s), 4 repository file(s), 0 entity file(s), `BE_SRC=16` under `admin-seats/seats-matrix`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency interceptor (`AdminCoreIdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `matrix-constants/admin-seats-matrix-events.constants.ts` | `constants` |
| `matrix-constants/admin-seats-matrix.constants.ts` | `constants` |
| `matrix-controllers/admin-seats-matrix-command.controller.ts` | `controller` |
| `matrix-controllers/admin-seats-matrix-query.controller.ts` | `controller` |
| `matrix-domain/admin-seats-matrix.domain.ts` | `domain` |
| `matrix-dto/admin-seats-matrix.dto.ts` | `dto` |
| `matrix-exceptions/admin-seats-matrix.exceptions.ts` | `exceptions` |
| `matrix-mappers/admin-seats-matrix-rag.mapper.ts` | `mapper` |
| `matrix-mappers/admin-seats-matrix.mapper.ts` | `mapper` |
| `matrix-repositories/admin-seats-matrix-allocation.repository.ts` | `repository` |
| `matrix-repositories/admin-seats-matrix-read.repository.ts` | `repository` |
| `matrix-repositories/admin-seats-matrix-write.repository.ts` | `repository` |
| `matrix-repositories/admin-seats-matrix.repository.ts` | `repository` |
| `matrix-services/admin-seats-matrix.service.ts` | `service` |
| `matrix-types/admin-seats-matrix.types.ts` | `types` |
| `seats-matrix.module.ts` | `module` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-seats-matrix-command.controller` | POST | `/api/v1/admin/seats_shifts_lockers/seat-matrix/seats` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-seats-matrix-command.controller` | PATCH | `/api/v1/admin/seats_shifts_lockers/seat-matrix/:id/status` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-seats-matrix-command.controller` | POST | `/api/v1/admin/seats_shifts_lockers/seat-matrix/:id/allocate` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-seats-matrix-command.controller` | POST | `/api/v1/admin/seats_shifts_lockers/seat-matrix/:id/vacate` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-seats-matrix-command.controller` | PATCH | `/api/v1/admin/seats_shifts_lockers/seat-matrix/:id/shift` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-seats-matrix-query.controller` | GET | `/api/v1/admin/seats_shifts_lockers/seat-matrix` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-seats-matrix-query.controller` | GET | `/api/v1/admin/seats_shifts_lockers/seat-matrix/options` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `seats-matrix-backend-contract.md`.
- DTOs: `admin-seats-matrix.dto.ts`.
- Mappers: `admin-seats-matrix-rag.mapper.ts`, `admin-seats-matrix.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_seats/seats_matrix` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **POST `/api/v1/admin/seats_shifts_lockers/seat-matrix/seats`**: Guards -> `admin-seats-matrix-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/seats_shifts_lockers/seat-matrix/:id/status`**: Guards -> `admin-seats-matrix-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **POST `/api/v1/admin/seats_shifts_lockers/seat-matrix/:id/allocate`**: Guards -> `admin-seats-matrix-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **POST `/api/v1/admin/seats_shifts_lockers/seat-matrix/:id/vacate`**: Guards -> `admin-seats-matrix-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/seats_shifts_lockers/seat-matrix/:id/shift`**: Guards -> `admin-seats-matrix-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/seats_shifts_lockers/seat-matrix`**: Guards -> `admin-seats-matrix-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/seats_shifts_lockers/seat-matrix/options`**: Guards -> `admin-seats-matrix-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:seats-matrix')`); roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`; quota enforcement via `CoreQuotaPolicyService` (`SEATS` & `MEMBERS`).
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: none (read/join view only).
- Migrations: none (historical applied migrations immutable per Rule 24).

## 9. Repository Layer & Query Methods
- Repositories (4): `admin-seats-matrix-allocation.repository.ts`, `admin-seats-matrix-read.repository.ts`, `admin-seats-matrix-write.repository.ts`, `admin-seats-matrix.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `seats-matrix`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts`): `ADMIN.SEATS_MATRIX.SEAT_CREATED`, `ADMIN.SEATS_MATRIX.STATUS_UPDATED`, `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`, `ADMIN.SEATS_MATRIX.SEAT_VACATED`, `ADMIN.SEATS_MATRIX.SHIFT_UPDATED`.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI locales: `1` error key, `1` message key (1:1 parity verified; Devanagari script in HI JSON).

## 15. Security, PII & Audit Logging Requirements
- PII fields stripped in `?format=rag` mappers (Rule 117) while preserving the `ApiSuccess` envelope.
- Mutations record `public.audit_logs` with verified JWT `actorId` (`401` if missing) inside the same database transaction.

## 16. Approved External & Infrastructure Dependencies
- Declared host contracts (`contracts/required-core-contracts.json`, budget `<=7`): 7/7 (`AdminJwtAuthGuard`, `AdminRolesGuard`, `AdminIdempotencyInterceptor`, `normalize-pg-rows`, `pagination.utils`, `api-response.types`, `base-branch-scoped.entity`).
- Sibling sub-module dependencies: **NONE** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:` (Rules 76/79).
- Rule 75 file-size limits verified (`0` violations).

## 18. ADR & Preserved Module Notes
- **In-Scope**: 7 HTTP routes under `/api/v1/admin/seats_shifts_lockers/seat-matrix`.
- **Authorized Same-DB Tables**: `public.admin_seats`, `public.admin_members`, `public.admin_shifts`, `public.admin_membership_plans`, `public.admin_lockers`, `public.branches`, `public.libraries`, `public.audit_logs`, `public.outbox_events`.
- **Non-Scope**: Auth guards, idempotency interceptor, global exception filter, and outbox relay worker belong to host/`admin-core`. Zero sibling submodule imports (Rule 0A.2).
- Added `assertActor` (`401`) on all 5 mutations (`POST /seats`, `PATCH /:id/status`, `POST /:id/allocate`, `POST /:id/vacate`, `PATCH /:id/shift`).
- Added `FOR UPDATE OF s` locks on all seat mutations + `branchExists` on `createSeat` + `shiftExists` on `updateSeatShift` + atomic `FREE` locker claim on `allocateSeat`.
- Committed `public.audit_logs` + Rule 50 `public.outbox_events` (`ADMIN.SEATS_MATRIX.{SEAT_CREATED,STATUS_UPDATED,SEAT_ALLOCATED,SEAT_VACATED,SHIFT_UPDATED}`).
- Fixed invalid `'EXPIRING'` value against `admin_members_status_enum` (`status = 'ACTIVE'::public.admin_members_status_enum`) and added explicit PG enum casts for `admin_seats`, `admin_members`, `admin_membership_plans`, and `admin_lockers`.
- Replaced host `CURRENT_DATE` / UTC expiry defaults with tenant-timezone expressions (`libraries.timezone`, fallback `Asia/Kolkata`).
- **Unit 25 Fixes (v1.3.0)**: Added `ParseUUIDPipe` on all 4 `:id` routes (`PATCH :id/status`, `POST :id/allocate`, `POST :id/vacate`, `PATCH :id/shift`), extracted `ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE` & `ADMIN_SEATS_MATRIX_EVENT_SCHEMA_VERSION` constants (`$11::text`/`$13::text`/`$6::text` in allocation SQL, `$6::int` in `insertMatrixOutboxEvent`).
- **Unit 27 Fixes (2026-12-26)**: **P0 live-DB crash fix** in `admin-seats-matrix-allocation.repository.ts` — replaced invalid `'PENDING'::public.admin_members_fee_status_enum` (which threw `22P02` on PG `18.4`, enum only allows `{PAID,DUE}`) with `'DUE'::public.admin_members_fee_status_enum`; added `branchname`/`branch_name` to RAG mapper `PII_KEYS_LOWER`; added PII-free NestJS `Logger` `SEATS_MATRIX_DB_ERROR` in `mapPgError`; replaced UTC `toISOString().slice(0, 10)` in `allocateSeat` with `Intl.DateTimeFormat('en-CA', { timeZone: ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE })`; removed unused `AdminSeatsMatrixConflictException` import in `write.repository.ts`; added nested RAG PII, fee_status enum regression & EN/HI catalog parity tests.

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-seats-matrix.spec.ts`.
- Fixtures (8-state catalog): `admin-seats-matrix-8states.fixture.ts`, `admin-seats-matrix-mock-scenarios.ts`.
- Harness: `admin-seats-matrix.harness.ts`, `seats-matrix.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `seats-matrix/` under `src/backend-admin/admin-modules/admin-seats/`.
2. Wire inside `admin-seats.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (7/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 25 audit fixes: `ParseUUIDPipe` on 4 `:id` routes, default timezone & outbox schema-version constants. |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
