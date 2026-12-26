---
feature: "admin-members-enquiries"
owner_role: "admin"
domain: "admin-members"
module_version: "1.3.0"
api_contract_source: "members-enquiries-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin members-enquiries Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 9 HTTP route(s) across 2 controllers (`Command`, `Query`), 1 service file + 1 helper, 3 repository file(s), 2 entity file(s) (`BE_SRC=17` non-test/non-migration/non-contract `.ts` files) under `admin-members/members-enquiries`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), feature gating (`CoreFeatureEntitlementGuard` + `@RequireFeature('admin:members-enquiries')`), durable idempotency interceptor (`IdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `enquiries-constants/admin-members-enquiries.constants.ts` | `constants` |
| `enquiries-controllers/admin-members-enquiries-command.controller.ts` | `controller` |
| `enquiries-controllers/admin-members-enquiries-query.controller.ts` | `controller` |
| `enquiries-domain/admin-members-enquiries.domain.ts` | `domain` |
| `enquiries-dto/admin-members-enquiries.dto.ts` | `dto` |
| `enquiries-exceptions/admin-members-enquiries.exceptions.ts` | `exceptions` |
| `enquiries-mappers/admin-members-enquiries-rag.mapper.ts` | `mapper` |
| `enquiries-mappers/admin-members-enquiries.mapper.ts` | `mapper` |
| `enquiries-repositories/admin-members-enquiries-enquiry.entity.ts` | `entity` |
| `enquiries-repositories/admin-members-enquiries-follow-up.entity.ts` | `entity` |
| `enquiries-repositories/admin-members-enquiries-read.repository.ts` | `repository` |
| `enquiries-repositories/admin-members-enquiries-write.repository.ts` | `repository` |
| `enquiries-repositories/admin-members-enquiries.repository.ts` | `repository` |
| `enquiries-services/admin-members-enquiries.service.ts` | `service` |
| `enquiries-types/admin-members-enquiries.types.ts` | `types` |
| `members-enquiries.module.ts` | `module` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-members-enquiries-command.controller` | POST | `/api/v1/admin/crm` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-enquiries-command.controller` | PATCH | `/api/v1/admin/crm/:id/status` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-enquiries-command.controller` | POST | `/api/v1/admin/crm/:id/follow-ups` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-enquiries-query.controller` | GET | `/api/v1/admin/crm` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-enquiries-query.controller` | GET | `/api/v1/admin/crm/staff` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-enquiries-query.controller` | GET | `/api/v1/admin/crm/shifts` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-enquiries-query.controller` | GET | `/api/v1/admin/crm/:id` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `members-enquiries-backend-contract.md`.
- DTOs: `admin-members-enquiries.dto.ts`.
- Mappers: `admin-members-enquiries-rag.mapper.ts`, `admin-members-enquiries.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_members/members_enquiries` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **POST `/api/v1/admin/crm`**: Guards -> `admin-members-enquiries-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/crm/:id/status`**: Guards -> `admin-members-enquiries-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **POST `/api/v1/admin/crm/:id/follow-ups`**: Guards -> `admin-members-enquiries-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/crm`**: Guards -> `admin-members-enquiries-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/crm/staff`**: Guards -> `admin-members-enquiries-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/crm/shifts`**: Guards -> `admin-members-enquiries-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/crm/:id`**: Guards -> `admin-members-enquiries-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard`; roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-members-enquiries-enquiry.entity.ts` -> `public.admin_enquiries`, `admin-members-enquiries-follow-up.entity.ts` -> `public.admin_enquiry_follow_ups`.
- Migrations: `1796500000018-AdminMembersEnquiries-CreateTables.ts`.

## 9. Repository Layer & Query Methods
- Repositories (3): `admin-members-enquiries-read.repository.ts`, `admin-members-enquiries-write.repository.ts`, `admin-members-enquiries.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `members-enquiries`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts`): `MEMBER.ENQUIRY.CREATED`, `MEMBER.ENQUIRY.STATUS_UPDATED`, `MEMBER.ENQUIRY.FOLLOW_UP_ADDED`.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI locales (Devanagari HI): `6` error keys, `7` message keys.
- `mapPgError` emits PII-free NestJS `Logger` line `MEMBERS_ENQUIRIES_DB_ERROR name=<errName> pgCode=<code|none>`.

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
- **In-Scope**: 7 HTTP routes under `/api/v1/admin/crm`: `GET /`, `GET /staff`, `GET /shifts`, `GET /:id`, `POST /`, `PATCH /:id/status`, `POST /:id/follow-ups`.
- **Owned Tables**: `public.admin_enquiries`, `public.admin_enquiry_follow_ups`.
- **Authorized Same-DB Read Joins**: `public.branches`, `public.admin_members`, `public.admin_staff`, `public.admin_shifts`, `public.libraries`, `public.audit_logs`, `public.outbox_events`.
- **Non-Scope**: Auth guards, idempotency interceptor, global exception filter, and outbox relay worker belong to host/`admin-core`. Zero sibling submodule imports (Rule 0A.2).
- Added `assertActor` (`401`) on all 3 mutations (`POST /`, `PATCH /:id/status`, `POST /:id/follow-ups`).
- Fixed live PG **`42P08`** crash on `PATCH /:id/status` (`SET status = $3::varchar`, `CASE WHEN $3::varchar = 'LOST'`, `COALESCE($4::varchar, lost_reason)`).
- Wrapped `updateStatus` and `addFollowUp` in `ds.transaction` with `FOR UPDATE OF e` locks.
- Added `public.audit_logs` and Rule 50 `public.outbox_events` (`MEMBER.ENQUIRY.{CREATED,STATUS_UPDATED,FOLLOW_UP_ADDED}`).
- **Unit 22 Fixes (2026-12-26)**: Added PII-free NestJS `Logger` (`MEMBERS_ENQUIRIES_DB_ERROR`, `service.ts` `298/300L`); upgraded RAG mapper to recursive case-insensitive scrub adding `branchName`/`branch_name`/`tenantId`/`tenant_id`/`lost_reason`/`handled_by`/`byStaff`/`by_staff_name`; synced all 9 routes (incl. `PATCH /:id` & `DELETE /:id`), `CoreFeatureEntitlementGuard`, `event-registry:246-250`, and Devanagari HI `6/7` locale counts.

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-members-enquiries.spec.ts`.
- Fixtures (8-state catalog): `admin-members-enquiries-8states.fixture.ts`, `admin-members-enquiries-mock-scenarios.ts`.
- Harness: `admin-members-enquiries.harness.ts`, `members-enquiries.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `members-enquiries/` under `src/backend-admin/admin-modules/admin-members/`.
2. Wire inside `admin-members.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (7/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 22 audit fixes: `ParseUUIDPipe` on all 3 `:id` routes, bound `$11::text` default timezone & `$6::int` outbox schema-version constants, redacted `name` in RAG `PII_KEYS` and `title`. |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
