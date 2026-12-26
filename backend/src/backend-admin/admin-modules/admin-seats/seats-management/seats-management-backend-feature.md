---
feature: "admin-seats-management"
owner_role: "admin"
domain: "admin-seats"
module_version: "1.4.0"
api_contract_source: "seats-management-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin seats-management Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 5 HTTP route(s), 1 service file(s), 2 repository file(s), 1 entity file(s) (`BE_SRC=15`) under `admin-seats/seats-management`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency interceptor (`AdminCoreIdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `management-constants/admin-seats-management-events.constants.ts` | `constants` |
| `management-constants/admin-seats-management.constants.ts` | `constants` |
| `management-controllers/admin-seats-management-command.controller.ts` | `controller` |
| `management-controllers/admin-seats-management-query.controller.ts` | `controller` |
| `management-domain/admin-seats-management.domain.ts` | `domain` |
| `management-dto/admin-seats-management.dto.ts` | `dto` |
| `management-exceptions/admin-seats-management.exceptions.ts` | `exceptions` |
| `management-mappers/admin-seats-management-rag.mapper.ts` | `mapper` |
| `management-mappers/admin-seats-management.mapper.ts` | `mapper` |
| `management-repositories/admin-seats-management-read.repository.ts` | `repository` |
| `management-repositories/admin-seats-management-seat.entity.ts` | `entity` |
| `management-repositories/admin-seats-management-write.repository.ts` | `repository` |
| `management-services/admin-seats-management.service.ts` | `service` |
| `management-types/admin-seats-management.types.ts` | `types` |
| `seats-management.module.ts` | `module` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-seats-management-command.controller` | POST | `/api/v1/admin/seats` | `createSeat` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-seats-management-command.controller` | PATCH | `/api/v1/admin/seats/:id` | `updateSeat` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-seats-management-command.controller` | DELETE | `/api/v1/admin/seats/:id` | `deleteSeat` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-seats-management-query.controller` | GET | `/api/v1/admin/seats/shifts` | `listShifts` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-seats-management-query.controller` | GET | `/api/v1/admin/seats` | `listSeats` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `seats-management-backend-contract.md`.
- DTOs: `admin-seats-management.dto.ts`.
- Mappers: `admin-seats-management-rag.mapper.ts`, `admin-seats-management.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_seats/seats_management` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **POST `/api/v1/admin/seats`**: Guards -> `admin-seats-management-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/seats/:id`**: Guards -> `admin-seats-management-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **DELETE `/api/v1/admin/seats/:id`**: Guards -> `admin-seats-management-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/seats`**: Guards -> `admin-seats-management-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard`; roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-seats-management-seat.entity.ts` -> `public.admin_seats`.
- Migrations: `1796500000020-AdminSeatsManagement-CreateTable.ts`, `1796500000037-AdminSeatsManagement-PartialUniqueActiveCode.ts`, `1796600000151-AdminSeatsManagement-PartialUniqueActiveCodeFix.ts`.

## 9. Repository Layer & Query Methods
- Repositories (2): `admin-seats-management-read.repository.ts`, `admin-seats-management-write.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `seats-management`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts:179-181`): `ADMIN.SEATS_MANAGEMENT.CREATED`, `ADMIN.SEATS_MANAGEMENT.UPDATED`, `ADMIN.SEATS_MANAGEMENT.DELETED`.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI locales: `en/` clean English, `hi/` clean Devanagari Hindi (`errors` + `messages`, exact key parity verified, zero Roman Hinglish).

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
- **In-Scope**: 4 HTTP routes under `/api/v1/admin/seats`: `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id`.
- **Owned Table**: `public.admin_seats`.
- **Authorized Same-DB Read Joins / Writes**: `public.branches`, `public.admin_shifts`, `public.admin_members` (occupant check), `public.audit_logs`, `public.outbox_events`.
- **Non-Scope**: Auth guards, idempotency interceptor, global exception filter, and outbox relay worker belong to host/`admin-core`. Zero sibling submodule imports (Rule 0A.2).
- Added `assertActor` (`401`) on all 3 mutations (`POST /`, `PATCH /:id`, `DELETE /:id`).
- Wrapped `updateSeat` and `deleteSeat` in `ds.transaction` with `FOR UPDATE OF s` lock (eliminating occupant check race on delete) and committed `public.audit_logs` + Rule 50 `public.outbox_events` (`ADMIN.SEATS_MANAGEMENT.{CREATED,UPDATED,DELETED}`).
- Added explicit PG enum casts (`::public.admin_seats_status_enum`, `::public.admin_members_status_enum` — removed invalid `'EXPIRING'` value from member status filter so live PG never throws `22P02`), `shiftExists` tenant ownership check on create/update, `ESCAPE '\\'` on `ILIKE`, and `, s.id ASC` / `, m.id DESC` tie-breakers.
- Added local-getter `formatSeatDateOnly`, strict `YYYY-MM-DD` regex + calendar-date validation on `lastMaintenanceDate`, non-blank `seatCode` guard on `updateSeat`, and `@IsIn(['json','rag'])`.
- **Unit 26 Re-Audit Fixes (2026-12-26)**: Upgraded RAG mapper to recursive case-insensitive `PII_KEYS_LOWER` scrub (incl. `assigned_to`, `library_id`, `branch_id`, `branch_name`, `tenant_id`, `student_name`, `member_name`); added PII-free NestJS `Logger` `SEATS_MANAGEMENT_DB_ERROR` in `mapPgError`; synced docs to `5` routes (incl. `GET /shifts`), `CoreFeatureEntitlementGuard`, `3` migrations (incl. `1796600000151`), `event-registry:179-181`, and `BE_SRC=15`.

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-seats-management.spec.ts`.
- Fixtures (8-state catalog): `admin-seats-management-8states.fixture.ts`, `admin-seats-management-mock-scenarios.ts`.
- Harness: `admin-seats-management.harness.ts`, `seats-management.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `seats-management/` under `src/backend-admin/admin-modules/admin-seats/`.
2. Wire inside `admin-seats.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (7/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 24 audit fixes: `ParseUUIDPipe` on `PATCH :id` & `DELETE :id`, outbox schema-version constant (`$6::int`). |
| 1.4.0 | 2026-12-25 | Wave8 Worker A | Converted `hi/` locales to clean Devanagari Hindi, added empty-`PATCH` guard (`400`), enriched `oldValue`/`newValue` audit metadata on create/update/delete, and synced entitlement/quota notes in contract docs. |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
