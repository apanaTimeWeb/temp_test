---
feature: "admin-members-directory"
owner_role: "admin"
domain: "admin-members"
module_version: "1.3.0"
api_contract_source: "members-directory-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin members-directory Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 8 HTTP route(s), 1 service file(s), 4 repository file(s), 1 entity file(s) under `admin-members/members-directory`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency interceptor (`AdminCoreIdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `directory-constants/admin-members-directory.constants.ts` | `constants` |
| `directory-controllers/admin-members-directory-command.controller.ts` | `controller` |
| `directory-controllers/admin-members-directory-query.controller.ts` | `controller` |
| `directory-domain/admin-members-directory.domain.ts` | `domain` |
| `directory-dto/admin-members-directory-extra.dto.ts` | `dto` |
| `directory-dto/admin-members-directory.dto.ts` | `dto` |
| `directory-exceptions/admin-members-directory.exceptions.ts` | `exceptions` |
| `directory-mappers/admin-members-directory-rag.mapper.ts` | `mapper` |
| `directory-mappers/admin-members-directory.mapper.ts` | `mapper` |
| `directory-repositories/admin-members-directory-ledger.repository.ts` | `repository` |
| `directory-repositories/admin-members-directory-member.entity.ts` | `entity` |
| `directory-repositories/admin-members-directory-read.repository.ts` | `repository` |
| `directory-repositories/admin-members-directory-write.repository.ts` | `repository` |
| `directory-repositories/admin-members-directory.repository.ts` | `repository` |
| `directory-services/admin-members-directory.service.ts` | `service` |
| `directory-types/admin-members-directory.types.ts` | `types` |
| `members-directory.module.ts` | `module` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-members-directory-command.controller` | POST | `/api/v1/admin/members` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-directory-command.controller` | PATCH | `/api/v1/admin/members/:id` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-directory-command.controller` | POST | `/api/v1/admin/members/:id/waivers` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-directory-command.controller` | DELETE | `/api/v1/admin/members/:id` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-directory-query.controller` | GET | `/api/v1/admin/members` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-directory-query.controller` | GET | `/api/v1/admin/members/options` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-directory-query.controller` | GET | `/api/v1/admin/members/:id/ledger` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-members-directory-query.controller` | GET | `/api/v1/admin/members/:id` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `members-directory-backend-contract.md`.
- DTOs: `admin-members-directory-extra.dto.ts`, `admin-members-directory.dto.ts`.
- Mappers: `admin-members-directory-rag.mapper.ts`, `admin-members-directory.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_members/members_directory` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **POST `/api/v1/admin/members`**: Guards -> `admin-members-directory-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/members/:id`**: Guards -> `admin-members-directory-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **POST `/api/v1/admin/members/:id/waivers`**: Guards -> `admin-members-directory-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **DELETE `/api/v1/admin/members/:id`**: Guards -> `admin-members-directory-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/members`**: Guards -> `admin-members-directory-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/members/options`**: Guards -> `admin-members-directory-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/members/:id/ledger`**: Guards -> `admin-members-directory-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/members/:id`**: Guards -> `admin-members-directory-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard`; roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-members-directory-member.entity.ts` -> `public.admin_members`.
- Migrations: `1796500000017-AdminMembersDirectory-CreateTable.ts`, `1796500000035-AdminMembersDirectory-PartialUniqueAndWaivers.ts`.

## 9. Repository Layer & Query Methods
- Repositories (4): `admin-members-directory-ledger.repository.ts`, `admin-members-directory-read.repository.ts`, `admin-members-directory-write.repository.ts`, `admin-members-directory.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `members-directory`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts`): `ADMIN.MEMBERS_DIRECTORY.CREATED`, `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `ADMIN.MEMBERS_DIRECTORY.WAIVER_GRANTED`, `ADMIN.MEMBERS_DIRECTORY.DELETED`.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI Roman Hinglish locales: `1` error keys, `1` message keys (zero Devanagari, parity verified).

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
- **In-Scope**: 8 HTTP routes under `/api/v1/admin/members`: `GET /`, `GET /options`, `GET /:id`, `GET /:id/ledger`, `POST /`, `PATCH /:id`, `DELETE /:id`, `POST /:id/waivers`.
- **Owned Tables**: `public.admin_members`, `public.admin_member_waivers`.
- **Authorized Same-DB Read Joins / Updates**: `public.branches`, `public.admin_membership_plans`, `public.admin_shifts`, `public.admin_seats`, `public.admin_lockers`, `public.admin_enquiries`, `public.admin_payments`, `public.admin_blacklist_entries`, `public.ledger_entries`, `public.audit_logs`, `public.outbox_events`, `public.libraries`.
- **Non-Scope**: Auth guards, idempotency interceptor, global exception filter, and outbox relay worker belong to host/`admin-core`. Zero sibling submodule imports (Rule 0A.2).
- Removed all 4 silent `.catch(() => [])` DB swallows in `getMemberLedger`.
- Split bloated `base.repository.ts` into `read`/`write`/`ledger` + thin facade and removed unused `admin-members-directory-base.repository.ts`.
- Added `assertActor` (`401`) and `FOR UPDATE OF m` pessimistic locks on `updateMember`, `deleteMember`, `grantWaiver`.
- Added explicit PG enum casts for `admin_members`, `admin_seats`, `admin_lockers`, `admin_membership_plans`, `admin_payments`, `admin_blacklist_entries`.
- **Unit 21 Fixes (v1.3.0)**: Added `ParseUUIDPipe` on all 5 `:id` routes (`PATCH :id`, `POST :id/waivers`, `DELETE :id`, `GET :id/ledger`, `GET :id`), extracted `ADMIN_MEMBERS_DIRECTORY_DEFAULT_CURRENCY` and `ADMIN_MEMBERS_DIRECTORY_EVENT_SCHEMA_VERSION` constants (`$6::int` in `insertMemberOutboxEvent`), removed stray empty `@nestjs/common` import in `write.repository.ts`, and redacted `'name'` from RAG `PII_KEYS` and `title`.

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-members-directory.spec.ts`.
- Fixtures (8-state catalog): `admin-members-directory-8states.fixture.ts`, `admin-members-directory-mock-scenarios.ts`.
- Harness: `admin-members-directory.harness.ts`, `members-directory.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `members-directory/` under `src/backend-admin/admin-modules/admin-members/`.
2. Wire inside `admin-members.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (7/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 21 audit fixes: `ParseUUIDPipe` on all 5 `:id` routes, currency & outbox schema-version constants (`$6::int`), removed stray empty `@nestjs/common` import, redacted `name` in RAG `PII_KEYS` and `title`. |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
