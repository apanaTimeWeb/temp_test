---
feature: "admin-settings-support"
owner_role: "admin"
domain: "admin-settings"
module_version: "1.3.0"
api_contract_source: "settings-support-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin settings-support Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP route(s), 1 service file(s), 2 repository file(s), 1 entity file(s) under `admin-settings/settings-support`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency interceptor (`AdminCoreIdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `settings-support.module.ts` | `module` |
| `support-constants/admin-settings-support-events.constants.ts` | `constants` |
| `support-constants/admin-settings-support.constants.ts` | `constants` |
| `support-controllers/admin-settings-support-command.controller.ts` | `controller` |
| `support-controllers/admin-settings-support-query.controller.ts` | `controller` |
| `support-domain/admin-settings-support.domain.ts` | `domain` |
| `support-dto/admin-settings-support.dto.ts` | `dto` |
| `support-exceptions/admin-settings-support.exceptions.ts` | `exceptions` |
| `support-mappers/admin-settings-support-rag.mapper.ts` | `mapper` |
| `support-mappers/admin-settings-support.mapper.ts` | `mapper` |
| `support-repositories/admin-settings-support-read.repository.ts` | `repository` |
| `support-repositories/admin-settings-support-ticket.entity.ts` | `entity` |
| `support-repositories/admin-settings-support-write.repository.ts` | `repository` |
| `support-services/admin-settings-support.service.ts` | `service` |
| `support-types/admin-settings-support.types.ts` | `types` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-settings-support-command.controller` | POST | `/api/v1/admin/support` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-settings-support-query.controller` | GET | `/api/v1/admin/support` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-settings-support-query.controller` | GET | `/api/v1/admin/support/announcements` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-settings-support-query.controller` | GET | `/api/v1/admin/support/:id` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `settings-support-backend-contract.md`.
- DTOs: `admin-settings-support.dto.ts`.
- Mappers: `admin-settings-support-rag.mapper.ts`, `admin-settings-support.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_settings/settings_support` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **POST `/api/v1/admin/support`**: Guards -> `admin-settings-support-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/support`**: Guards -> `admin-settings-support-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/support/announcements`**: Guards -> `admin-settings-support-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/support/:id`**: Guards -> `admin-settings-support-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard`; roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-settings-support-ticket.entity.ts` -> `public.admin_support_tickets`.
- Migrations: `1796500000024-AdminSettingsSupport-CreateTable.ts`.

## 9. Repository Layer & Query Methods
- Repositories (2): `admin-settings-support-read.repository.ts`, `admin-settings-support-write.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `settings-support`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts`): `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED`.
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
- Declared host contracts (`contracts/required-core-contracts.json`, budget `<=7`): 0/7 (none).
- Sibling sub-module dependencies: **NONE** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:` (Rules 76/79).
- Rule 75 file-size limits verified (`0` violations).

## 18. ADR & Preserved Module Notes
- **In-Scope**: 4 HTTP routes under `/api/v1/admin/support`: `GET /`, `GET /announcements`, `GET /:id`, `POST /`.
- **In-Scope**: Owned table `public.admin_support_tickets` (`priority` & `status` PG enums, zero duplicate indexes in live PG). Read-only platform notices from `public.superadmin_communication_notices_records`.
- **Non-Scope / Delegated**: Auth guards, idempotency interceptor, global exception filter, and BullMQ outbox relay worker belong to host/`admin-core`. Sibling submodules are never imported.
- `@UseGuards(JwtAuthGuard, RolesGuard)`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`.
- `createTicket` requires verified actor (`401`), verifies `branchExists` (`404`), writes ticket + `audit_logs` + `outbox_events` inside one transaction.
- `admin_support_tickets`: `priority` (`admin_support_tickets_priority_enum`: `LOW|MEDIUM|HIGH|URGENT`), `status` (`admin_support_tickets_status_enum`: `OPEN|IN_PROGRESS|RESOLVED|CLOSED`), zero duplicate indexes.
- `superadmin_communication_notices_records`: read-only SQL filter excludes `ARCHIVED|DELETED|DRAFT`.
- No local Redis cache or jobs. Emits `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED` via `public.outbox_events`.
- **Unit 29 Fixes (v1.3.0)**: Added `ParseUUIDPipe` on `GET :id`, extracted `ADMIN_SETTINGS_SUPPORT_EVENT_SCHEMA_VERSION` constant and bound `$6::int` in `writeOutboxEvent`.

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-settings-support.spec.ts`.
- Fixtures (8-state catalog): `admin-settings-support-8states.fixture.ts`, `admin-settings-support-mock-scenarios.ts`.
- Harness: `admin-settings-support.harness.ts`, `settings-support.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `settings-support/` under `src/backend-admin/admin-modules/admin-settings/`.
2. Wire inside `admin-settings.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (0/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 29 audit fixes: `ParseUUIDPipe` on `GET :id`, outbox schema-version constant (`$6::int`). |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
