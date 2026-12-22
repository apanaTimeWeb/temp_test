---
feature: "admin-staff-directory"
owner_role: "admin"
domain: "admin-staff"
module_version: "1.3.0"
api_contract_source: "staff-directory-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin staff-directory Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 10 HTTP route(s), 1 service file(s), 4 repository file(s), 1 entity file(s) under `admin-staff/staff-directory`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency interceptor (`AdminCoreIdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `directory-constants/admin-staff-directory.constants.ts` | `constants` |
| `directory-controllers/admin-staff-directory-command.controller.ts` | `controller` |
| `directory-controllers/admin-staff-directory-query.controller.ts` | `controller` |
| `directory-domain/admin-staff-directory-password.helper.ts` | `helper` |
| `directory-domain/admin-staff-directory.domain.ts` | `domain` |
| `directory-dto/admin-staff-bank-details.dto.ts` | `dto` |
| `directory-dto/admin-staff-directory-extra.dto.ts` | `dto` |
| `directory-dto/admin-staff-directory.dto.ts` | `dto` |
| `directory-exceptions/admin-staff-directory.exceptions.ts` | `exceptions` |
| `directory-mappers/admin-staff-directory-rag.mapper.ts` | `mapper` |
| `directory-mappers/admin-staff-directory.mapper.ts` | `mapper` |
| `directory-repositories/admin-staff-directory-audit-queries.repository.ts` | `repository` |
| `directory-repositories/admin-staff-directory-identity.repository.ts` | `repository` |
| `directory-repositories/admin-staff-directory-read.repository.ts` | `repository` |
| `directory-repositories/admin-staff-directory-staff.entity.ts` | `entity` |
| `directory-repositories/admin-staff-directory-write.repository.ts` | `repository` |
| `directory-services/admin-staff-directory.service.ts` | `service` |
| `directory-types/admin-staff-directory.types.ts` | `types` |
| `staff-directory.module.ts` | `module` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-staff-directory-command.controller` | POST | `/api/v1/admin/staff_users` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-directory-command.controller` | PATCH | `/api/v1/admin/staff_users/:id` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-directory-command.controller` | DELETE | `/api/v1/admin/staff_users/sessions/:sessionId` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-directory-command.controller` | POST | `/api/v1/admin/staff_users/:id/reset-password` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-directory-command.controller` | DELETE | `/api/v1/admin/staff_users/:id` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-directory-query.controller` | GET | `/api/v1/admin/staff_users` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-directory-query.controller` | GET | `/api/v1/admin/staff_users/sessions` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-directory-query.controller` | GET | `/api/v1/admin/staff_users/history` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-directory-query.controller` | GET | `/api/v1/admin/staff_users/activity` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-directory-query.controller` | GET | `/api/v1/admin/staff_users/:id` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `staff-directory-backend-contract.md`.
- DTOs: `admin-staff-bank-details.dto.ts`, `admin-staff-directory-extra.dto.ts`, `admin-staff-directory.dto.ts`.
- Mappers: `admin-staff-directory-rag.mapper.ts`, `admin-staff-directory.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_staff/staff_directory` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **POST `/api/v1/admin/staff_users`**: Guards -> `admin-staff-directory-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/staff_users/:id`**: Guards -> `admin-staff-directory-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **DELETE `/api/v1/admin/staff_users/sessions/:sessionId`**: Guards -> `admin-staff-directory-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **POST `/api/v1/admin/staff_users/:id/reset-password`**: Guards -> `admin-staff-directory-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **DELETE `/api/v1/admin/staff_users/:id`**: Guards -> `admin-staff-directory-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/staff_users`**: Guards -> `admin-staff-directory-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/staff_users/sessions`**: Guards -> `admin-staff-directory-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/staff_users/history`**: Guards -> `admin-staff-directory-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/staff_users/activity`**: Guards -> `admin-staff-directory-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/staff_users/:id`**: Guards -> `admin-staff-directory-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard`; roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-staff-directory-staff.entity.ts` -> `public.admin_staff`.
- Migrations: `1796500000027-AdminStaffDirectory-CreateTable.ts`.

## 9. Repository Layer & Query Methods
- Repositories (4): `admin-staff-directory-audit-queries.repository.ts`, `admin-staff-directory-identity.repository.ts`, `admin-staff-directory-read.repository.ts`, `admin-staff-directory-write.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `staff-directory`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts`): `ADMIN.STAFF_DIRECTORY.CREATED`, `ADMIN.STAFF_DIRECTORY.UPDATED`, `ADMIN.STAFF_DIRECTORY.STATUS_CHANGED`, `ADMIN.STAFF_DIRECTORY.DELETED`, `ADMIN.STAFF_DIRECTORY.PASSWORD_RESET`, `ADMIN.STAFF_DIRECTORY.SESSION_REVOKED`.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI Roman Hinglish locales: `6` error keys, `10` message keys (zero Devanagari, parity verified).

## 15. Security, PII & Audit Logging Requirements
- PII fields stripped in `?format=rag` mappers (Rule 117) while preserving the `ApiSuccess` envelope.
- Mutations record `public.audit_logs` with verified JWT `actorId` (`401` if missing) inside the same database transaction.

## 16. Approved External & Infrastructure Dependencies
- Declared host contracts (`contracts/required-core-contracts.json`, budget `<=7`): 1/7 (`CoreAuthorizationContextService`).
- Sibling sub-module dependencies: **NONE** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:` (Rules 76/79).
- Rule 75 file-size limits verified (`0` violations).

## 18. ADR & Preserved Module Notes
- **In-Scope**: 10 HTTP routes under `/api/v1/admin/staff_users` (alias `/api/v1/admin/staff`) matching frontend `admin_staff_directory.url_config.ts` and `.api.ts` 1:1.
- **In-Scope**: `AdminStaffDirectoryService`, concern-split repositories (`read`, `write`, `identity`, `audit-queries`), pure `scrypt` password helper (`directory-domain/admin-staff-directory-password.helper.ts`), owned table `admin_staff` (with authorized same-DB read/identity joins on `branches`, `users`, `roles`, `role_user_assignments`, `user_sessions`, `user_login_attempts`, `audit_logs`).
- **Non-Scope / Delegated**: Authentication (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency store, global exception filter forwarding, and BullMQ outbox relay worker are host/`admin-core` concerns; sibling sub-modules `staff-attendance` and `staff-payroll` are never imported (Rule 0A.2).
- Strict layer separation & Rule 75 compliance: removed barrel re-exports from `dto.ts`, split `base.repository.ts` (`439L`) and `repository.ts` (`209L`) into `read`, `write`, `identity`, and `audit-queries` (`<=200L` each), compacted `service.ts` (`459L -> <=300L`).
- Mandatory verified JWT actor (`401`) on all 5 mutations, `FOR UPDATE` locking on update/delete/reset-password, targeted `invalidateSession(userId, sessionId)` (replaced global `invalidateAllSessions()`), unexpired-session filter `(us.expires_at IS NULL OR us.expires_at > NOW())`.
- Live PG parity: explicit `::public.admin_staff_status_enum` casts; non-partial `UQ_adm_staff_gym_email` and `UQ_adm_staff_gym_username` checked including soft-deleted rows + `23505 -> 409` (`driverError?.code`). Zero duplicate indexes on `admin_staff`.
- Applied migration `1796500000027` untouched (Rule 24); schema drift (`varchar` + partial UQ in migration vs PG enum + non-partial UQ in live DB) documented.
- Resolved decisions (2026-12-20): removed direct cross-role write to `public.superadmin_users_directory_records` from `resetStaffPassword` (`ADMIN.STAFF_DIRECTORY.PASSWORD_RESET` outbox payload now includes `masterUserId`) and removed read-path `syncMissingLibraryManagers` backfill from `GET /` (`listStaff` is now strictly read-only).
- Host follow-ups: BullMQ relay worker for `outbox_events`, global filter `validationErrors`/`messageKey` forwarding, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-staff-directory.spec.ts`.
- Fixtures (8-state catalog): `admin-staff-directory-8states.fixture.ts`, `admin-staff-directory-mock-scenarios.ts`.
- Harness: `admin-staff-directory.harness.ts`, `staff-directory.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `staff-directory/` under `src/backend-admin/admin-modules/admin-staff/`.
2. Wire inside `admin-staff.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (1/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 33 audit: added `ParseUUIDPipe` on all `5` `:id`/`:sessionId` params, parameterized outbox `schema_version` (`$6::int` via `ADMIN_STAFF_DIRECTORY_OUTBOX_SCHEMA_VERSION`), extracted `ADMIN_STAFF_DIRECTORY_DEFAULT_CURRENCY`, and verified live PG TX rollback check. |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
