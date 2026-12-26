---
feature: "admin-lockers-matrix"
owner_role: "admin"
domain: "admin-lockers"
module_version: "1.3.0"
api_contract_source: "lockers-matrix-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin lockers-matrix Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 8 HTTP route(s), 1 service file(s), 5 repository file(s), 2 entity file(s) under `admin-lockers/lockers-matrix`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency interceptor (`AdminCoreIdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `lockers-matrix.module.ts` | `module` |
| `matrix-constants/admin-lockers-matrix.constants.ts` | `constants` |
| `matrix-controllers/admin-lockers-matrix-command.controller.ts` | `controller` |
| `matrix-controllers/admin-lockers-matrix-query.controller.ts` | `controller` |
| `matrix-domain/admin-lockers-matrix.domain.ts` | `domain` |
| `matrix-dto/admin-lockers-matrix-bulk.dto.ts` | `dto` |
| `matrix-dto/admin-lockers-matrix.dto.ts` | `dto` |
| `matrix-exceptions/admin-lockers-matrix.exceptions.ts` | `exceptions` |
| `matrix-mappers/admin-lockers-matrix-rag.mapper.ts` | `mapper` |
| `matrix-mappers/admin-lockers-matrix.mapper.ts` | `mapper` |
| `matrix-repositories/admin-lockers-matrix-bulk-write.repository.ts` | `repository` |
| `matrix-repositories/admin-lockers-matrix-locker.entity.ts` | `entity` |
| `matrix-repositories/admin-lockers-matrix-policy.entity.ts` | `entity` |
| `matrix-repositories/admin-lockers-matrix-policy.repository.ts` | `repository` |
| `matrix-repositories/admin-lockers-matrix-read.repository.ts` | `repository` |
| `matrix-repositories/admin-lockers-matrix-write.repository.ts` | `repository` |
| `matrix-repositories/admin-lockers-matrix.repository.ts` | `repository` |
| `matrix-services/admin-lockers-matrix.service.ts` | `service` |
| `matrix-types/admin-lockers-matrix.types.ts` | `types` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-lockers-matrix-command.controller` | POST | `/api/v1/admin/seats_shifts_lockers/lockers` | `createLocker` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:lockers-matrix')`, `ADMIN, LIBRARY_OWNER`) |
| `admin-lockers-matrix-command.controller` | POST | `/api/v1/admin/seats_shifts_lockers/lockers/bulk` | `bulkCreateLockers` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:lockers-matrix')`, `ADMIN, LIBRARY_OWNER`) |
| `admin-lockers-matrix-command.controller` | PATCH | `/api/v1/admin/seats_shifts_lockers/lockers/:id` | `updateLocker` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:lockers-matrix')`, `ADMIN, LIBRARY_OWNER`) |
| `admin-lockers-matrix-command.controller` | DELETE | `/api/v1/admin/seats_shifts_lockers/lockers/:id` | `deleteLocker` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:lockers-matrix')`, `ADMIN, LIBRARY_OWNER`) |
| `admin-lockers-matrix-command.controller` | PUT | `/api/v1/admin/seats_shifts_lockers/lockers/policy` | `upsertPolicy` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:lockers-matrix')`, `ADMIN, LIBRARY_OWNER`) |
| `admin-lockers-matrix-query.controller` | GET | `/api/v1/admin/seats_shifts_lockers/lockers` | `listLockers` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:lockers-matrix')`, `ADMIN, LIBRARY_OWNER`) |
| `admin-lockers-matrix-query.controller` | GET | `/api/v1/admin/seats_shifts_lockers/lockers/member-preview` | `previewMembers` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:lockers-matrix')`, `ADMIN, LIBRARY_OWNER`) |
| `admin-lockers-matrix-query.controller` | GET | `/api/v1/admin/seats_shifts_lockers/lockers/policy` | `getPolicy` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:lockers-matrix')`, `ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `lockers-matrix-backend-contract.md`.
- DTOs: `admin-lockers-matrix-bulk.dto.ts`, `admin-lockers-matrix.dto.ts`.
- Mappers: `admin-lockers-matrix-rag.mapper.ts`, `admin-lockers-matrix.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_lockers/lockers_matrix` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **POST `/api/v1/admin/seats_shifts_lockers/lockers`**: Guards -> `admin-lockers-matrix-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **POST `/api/v1/admin/seats_shifts_lockers/lockers/bulk`**: Guards -> `admin-lockers-matrix-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/seats_shifts_lockers/lockers/:id`**: Guards -> `admin-lockers-matrix-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PUT `/api/v1/admin/seats_shifts_lockers/lockers/policy`**: Guards -> `admin-lockers-matrix-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/seats_shifts_lockers/lockers`**: Guards -> `admin-lockers-matrix-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/seats_shifts_lockers/lockers/policy`**: Guards -> `admin-lockers-matrix-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:lockers-matrix')`); roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-lockers-matrix-locker.entity.ts` -> `public.admin_lockers`, `admin-lockers-matrix-policy.entity.ts` -> `public.admin_locker_policies`.
- Migrations: `1796500000014-AdminLockersMatrix-CreateTable.ts`, `1796500000032-AdminLockersMatrix-CreatePolicyTable.ts`, `1796600000144-AdminLockersMatrix-PartialUniqueActiveCode.ts`.

## 9. Repository Layer & Query Methods
- Repositories (5): `admin-lockers-matrix-bulk-write.repository.ts`, `admin-lockers-matrix-policy.repository.ts`, `admin-lockers-matrix-read.repository.ts`, `admin-lockers-matrix-write.repository.ts`, `admin-lockers-matrix.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `lockers-matrix`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts:163-167`): `ADMIN.LOCKERS_MATRIX.CREATED`, `ADMIN.LOCKERS_MATRIX.BULK_CREATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `ADMIN.LOCKERS_MATRIX.DELETED`, `ADMIN.LOCKERS_MATRIX.POLICY_UPDATED`.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI locales (HI in Devanagari): `6` error keys, `7` message keys (incl. `deleted`).
- Unexpected DB/ORM errors emit PII-free NestJS `Logger` line `LOCKERS_MATRIX_DB_ERROR name=<errName> pgCode=<code|none>`.

## 15. Security, PII & Audit Logging Requirements
- PII fields stripped in `?format=rag` mappers (Rule 117) while preserving the `ApiSuccess` envelope.
- Mutations record `public.audit_logs` with verified JWT `actorId` (`401` if missing) inside the same database transaction.

## 16. Approved External & Infrastructure Dependencies
- Declared host contracts (`contracts/required-core-contracts.json`, budget `<=7`): 7/7 (`JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows`).
- Sibling sub-module dependencies: **NONE** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:` (Rules 76/79).
- Rule 75 file-size limits verified (`0` violations).

## 18. ADR & Preserved Module Notes
- **6 Routes** under `/api/v1/admin/seats_shifts_lockers/lockers` (`POST /`, `POST /bulk`, `PATCH /:id`, `PUT /policy`, `GET /`, `GET /policy`).
- **Guards**: `JwtAuthGuard`, `RolesGuard` (`AdminRole.ADMIN`, `AdminRole.LIBRARY_OWNER`).
- **Owned Tables**: `public.admin_lockers` (`admin_lockers_status_enum`), `public.admin_locker_policies`.
- **Related Tables**: `public.audit_logs`, `public.outbox_events` (`LOCKER.*` v1), `public.admin_members`/`public.branches` (read joins/ownership).
- **Applied Migrations (untouched, Rule 24)**: `1796500000014-AdminLockersMatrix-CreateTable.ts`, `1796500000032-AdminLockersMatrix-CreatePolicyTable.ts`.
- **Live PG Schema Note (`⚠️`)**: `admin_lockers.status` live PG enum `public.admin_lockers_status_enum` has `{FREE,OCCUPIED,MAINTENANCE,EXPIRED,UNKNOWN}`; verify alignment against applied migration `1796500000014` in a fresh disposable DB replay (Rule 24 untouched).
- **Unit 18 Fixes (v1.3.0)**: Added `ParseUUIDPipe` on `PATCH :id`, extracted `ADMIN_LOCKERS_MATRIX_DEFAULT_CURRENCY` and `ADMIN_LOCKERS_MATRIX_EVENT_SCHEMA_VERSION` constants (bound `$6::int` in `insertLockerOutboxEvent`), removed stray empty `@nestjs/common` imports in policy & write repositories, and added `'studentName'` to RAG `PII_KEYS`.
- Fixed unqualified `RETURNING` subqueries (`library_id`/`branch_id`/`allotted_member_id`) and added `b.library_id = l.library_id`.
- All 4 mutations require `Idempotency-Key` and verified JWT `actorId` (`401`), writing `audit_logs` and Rule 50 `outbox_events` atomically.
- `updateLocker` locks row via `FOR UPDATE OF l`, validates branch-scoped member ownership (`404`), prevents duplicate active locker (`409`), and stamps `allotted_by_staff_id` from JWT on `OCCUPIED`.

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-lockers-matrix.spec.ts`.
- Fixtures (8-state catalog): `admin-lockers-matrix-8states.fixture.ts`, `admin-lockers-matrix-mock-scenarios.ts`.
- Harness: `admin-lockers-matrix.harness.ts`, `lockers-matrix.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `lockers-matrix/` under `src/backend-admin/admin-modules/admin-lockers/`.
2. Wire inside `admin-lockers.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (7/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 18 audit fixes: `ParseUUIDPipe` on `PATCH :id`, currency & outbox schema-version constants, removed stray empty `@nestjs/common` imports, added `studentName` to RAG `PII_KEYS`, and noted live PG enum check. |
| 1.4.0 | 2026-12-26 | Antigravity | Unit 18 deep audit fixes: registered missing `ADMIN.LOCKERS_MATRIX.DELETED` in `src/core/event-registry.constants.ts:165` (fixed relay `EVENT.CONTRACT.NOT_REGISTERED` crash!); added PII-free NestJS `Logger` (`LOCKERS_MATRIX_DB_ERROR`) in service; cast `allotted_date::text` & `expiry_date::text` in read/write repos; added snake_case PII keys (`smart_id`, `allotted_by_manager`, `allotted_by_staff_id`, `branchName`/`branch_name`) in RAG mapper; added `deleted` EN/HI message keys; synced contract/feature docs (`8` routes, `CoreFeatureEntitlementGuard`, `CoreQuotaPolicyService`, `1796600000144`, Devanagari HI `6/7`). |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
