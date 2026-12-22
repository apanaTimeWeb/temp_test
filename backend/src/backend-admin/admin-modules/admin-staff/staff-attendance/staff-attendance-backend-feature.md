---
feature: "admin-staff-attendance"
owner_role: "admin"
domain: "admin-staff"
module_version: "1.3.0"
api_contract_source: "staff-attendance-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin staff-attendance Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 8 HTTP route(s), 1 service file(s), 2 repository file(s), 3 entity file(s) under `admin-staff/staff-attendance`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency interceptor (`AdminCoreIdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `attendance-constants/admin-staff-attendance.constants.ts` | `constants` |
| `attendance-controllers/admin-staff-attendance-command.controller.ts` | `controller` |
| `attendance-controllers/admin-staff-attendance-query.controller.ts` | `controller` |
| `attendance-domain/admin-staff-attendance.domain.ts` | `domain` |
| `attendance-dto/admin-staff-attendance-extra.dto.ts` | `dto` |
| `attendance-dto/admin-staff-attendance.dto.ts` | `dto` |
| `attendance-exceptions/admin-staff-attendance.exceptions.ts` | `exceptions` |
| `attendance-mappers/admin-staff-attendance-rag.mapper.ts` | `mapper` |
| `attendance-mappers/admin-staff-attendance.mapper.ts` | `mapper` |
| `attendance-repositories/admin-staff-attendance-leave-request.entity.ts` | `entity` |
| `attendance-repositories/admin-staff-attendance-read.repository.ts` | `repository` |
| `attendance-repositories/admin-staff-attendance-record.entity.ts` | `entity` |
| `attendance-repositories/admin-staff-attendance-roster-slot.entity.ts` | `entity` |
| `attendance-repositories/admin-staff-attendance-write.repository.ts` | `repository` |
| `attendance-services/admin-staff-attendance.service.ts` | `service` |
| `attendance-types/admin-staff-attendance.types.ts` | `types` |
| `staff-attendance.module.ts` | `module` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-staff-attendance-command.controller` | POST | `/api/v1/admin/staff_attendance` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-attendance-command.controller` | POST | `/api/v1/admin/staff_attendance/regularize` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-attendance-command.controller` | POST | `/api/v1/admin/staff_attendance/roster` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-attendance-command.controller` | POST | `/api/v1/admin/staff_attendance/leaves` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-attendance-command.controller` | PATCH | `/api/v1/admin/staff_attendance/leaves/:id/decision` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-attendance-query.controller` | GET | `/api/v1/admin/staff_attendance` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-attendance-query.controller` | GET | `/api/v1/admin/staff_attendance/roster` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-attendance-query.controller` | GET | `/api/v1/admin/staff_attendance/leaves` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `staff-attendance-backend-contract.md`.
- DTOs: `admin-staff-attendance-extra.dto.ts`, `admin-staff-attendance.dto.ts`.
- Mappers: `admin-staff-attendance-rag.mapper.ts`, `admin-staff-attendance.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_staff/staff_attendance` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **POST `/api/v1/admin/staff_attendance`**: Guards -> `admin-staff-attendance-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **POST `/api/v1/admin/staff_attendance/regularize`**: Guards -> `admin-staff-attendance-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **POST `/api/v1/admin/staff_attendance/roster`**: Guards -> `admin-staff-attendance-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **POST `/api/v1/admin/staff_attendance/leaves`**: Guards -> `admin-staff-attendance-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/staff_attendance/leaves/:id/decision`**: Guards -> `admin-staff-attendance-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/staff_attendance`**: Guards -> `admin-staff-attendance-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/staff_attendance/roster`**: Guards -> `admin-staff-attendance-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/staff_attendance/leaves`**: Guards -> `admin-staff-attendance-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard`; roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-staff-attendance-leave-request.entity.ts` -> `public.admin_staff_leave_requests`, `admin-staff-attendance-record.entity.ts` -> `public.admin_staff_attendance`, `admin-staff-attendance-roster-slot.entity.ts` -> `public.admin_staff_roster_slots`.
- Migrations: `1796500000026-AdminStaffAttendance-CreateTables.ts`.

## 9. Repository Layer & Query Methods
- Repositories (2): `admin-staff-attendance-read.repository.ts`, `admin-staff-attendance-write.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `staff-attendance`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts`): `ADMIN.STAFF_ATTENDANCE.MARKED`, `ADMIN.STAFF_ATTENDANCE.REGULARIZED`, `ADMIN.STAFF_ATTENDANCE.ROSTER_SAVED`, `ADMIN.STAFF_ATTENDANCE.LEAVE_REQUESTED`, `ADMIN.STAFF_ATTENDANCE.LEAVE_DECIDED`.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI Roman Hinglish locales: `6` error keys, `8` message keys (zero Devanagari, parity verified).

## 15. Security, PII & Audit Logging Requirements
- PII fields stripped in `?format=rag` mappers (Rule 117) while preserving the `ApiSuccess` envelope.
- Mutations record `public.audit_logs` with verified JWT `actorId` (`401` if missing) inside the same database transaction.

## 16. Approved External & Infrastructure Dependencies
- Declared host contracts (`contracts/required-core-contracts.json`, budget `<=7`): 0/7 (none).
- Sibling sub-module dependencies: **NONE** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:` (Rules 76/79).
- Rule 75 file-size limits verified (`0` violations).

## 18. ADR & Preserved Module Notes
- **In-Scope**: 8 HTTP routes under `/api/v1/admin/staff_attendance` (alias `/api/v1/admin/staff/attendance`) matching frontend `admin_staff_attendance.url_config.ts` and `.api.ts` 1:1.
- **In-Scope**: `AdminStaffAttendanceService`, concern-split `AdminStaffAttendanceReadRepository` & `AdminStaffAttendanceWriteRepository`, owned tables `admin_staff_attendance`, `admin_staff_leave_requests`, `admin_staff_roster_slots` (read-only ownership join on `admin_staff` and `branches`).
- **Non-Scope / Delegated**: Authentication (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency store, global exception filter forwarding, and BullMQ outbox relay worker are host/`admin-core` concerns; sibling sub-modules `staff-directory` and `staff-payroll` are never imported (Rule 0A.2).
- Strict layer separation: controllers, service, read repository, write repository, DTOs (`dto.ts` + `extra.dto.ts`, zero barrel re-export), types (`attendance-types/`), exceptions (`401`/`400`/`404`/`409`/`503`/`500` with `messageKey`/`validationErrors`), pure mappers (`formatAttendanceDateOnly` local-midnight safe, `isValidAttendanceCalendarDate`, `extractAttendancePgErrorCode`), envelope-preserving RAG mapper, EN/HI Roman Hinglish locales (`6` err / `8` msg keys), and 8-state fixture catalog.
- Live PostgreSQL enum casts: `public.admin_staff_attendance_status_enum`, `public.admin_staff_leave_requests_leave_type_enum`, `public.admin_staff_leave_requests_status_enum`.
- Transactional safety: verified JWT actor (`401`) on all 5 mutations, `findLeaveForUpdate` (`FOR UPDATE`) on `PATCH /leaves/:id/decision`, atomic `public.audit_logs` + `public.outbox_events` inserts inside `ds.transaction`.
- Host / schema notes: applied migration `1796500000026` uses `varchar` + `CHECK` + partial `UQ_adm_stf_att_staff_dt`, whereas live PG uses PG enums + non-partial `UQ_adm_stf_att_staff_dt` (zero duplicate indexes across all 3 tables); historical migration untouched per Rule 24.
- Host follow-ups: `ADMIN.STAFF_ATTENDANCE.*` registered in `src/core/event-registry.constants.ts:189-193`; pending items remain durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-staff-attendance.spec.ts`.
- Fixtures (8-state catalog): `admin-staff-attendance-8states.fixture.ts`, `admin-staff-attendance-mock-scenarios.ts`.
- Harness: `admin-staff-attendance.harness.ts`, `staff-attendance.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `staff-attendance/` under `src/backend-admin/admin-modules/admin-staff/`.
2. Wire inside `admin-staff.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (0/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 32 audit: added `ParseUUIDPipe` on `PATCH leaves/:id/decision`, parameterized outbox `schema_version` (`$6::int` via `ADMIN_STAFF_ATTENDANCE_OUTBOX_SCHEMA_VERSION`), confirmed `EVENT_REGISTRY` registration (`189-193`), and verified live PG TX rollback check across all 3 tables. |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
