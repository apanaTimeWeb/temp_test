---
feature: "admin-settings-branches"
owner_role: "admin"
domain: "admin-settings"
module_version: "1.3.0"
api_contract_source: "settings-branches-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin settings-branches Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 2 HTTP route(s), 1 service file(s), 2 repository file(s), 1 entity file(s), `BE_SRC=15` under `admin-settings/settings-branches`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency interceptor (`AdminCoreIdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `branches-constants/admin-settings-branches-events.constants.ts` | `constants` |
| `branches-constants/admin-settings-branches.constants.ts` | `constants` |
| `branches-controllers/admin-settings-branches-command.controller.ts` | `controller` |
| `branches-controllers/admin-settings-branches-query.controller.ts` | `controller` |
| `branches-domain/admin-settings-branches.domain.ts` | `domain` |
| `branches-dto/admin-settings-branches.dto.ts` | `dto` |
| `branches-exceptions/admin-settings-branches.exceptions.ts` | `exceptions` |
| `branches-mappers/admin-settings-branches-rag.mapper.ts` | `mapper` |
| `branches-mappers/admin-settings-branches.mapper.ts` | `mapper` |
| `branches-repositories/admin-settings-branches-branch-setting.entity.ts` | `entity` |
| `branches-repositories/admin-settings-branches-read.repository.ts` | `repository` |
| `branches-repositories/admin-settings-branches-write.repository.ts` | `repository` |
| `branches-services/admin-settings-branches.service.ts` | `service` |
| `branches-types/admin-settings-branches.types.ts` | `types` |
| `settings-branches.module.ts` | `module` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-settings-branches-command.controller` | PUT | `/api/v1/admin/settings/branches/:branchId` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-settings-branches-query.controller` | GET | `/api/v1/admin/settings/branches` | `HttpCode` | `JwtAuthGuard, RolesGuard` (`ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `settings-branches-backend-contract.md`.
- DTOs: `admin-settings-branches.dto.ts`.
- Mappers: `admin-settings-branches-rag.mapper.ts`, `admin-settings-branches.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_settings/settings_branches` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **PUT `/api/v1/admin/settings/branches/:branchId`**: Guards -> `admin-settings-branches-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/settings/branches`**: Guards -> `admin-settings-branches-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:settings-branches')`); roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-settings-branches-branch-setting.entity.ts` -> `public.admin_branch_settings`.
- Migrations: `1796500000021-AdminSettingsBranches-CreateTable.ts`, `1796500000038-AdminSettingsBranches-AddressOverride.ts`.

## 9. Repository Layer & Query Methods
- Repositories (2): `admin-settings-branches-read.repository.ts`, `admin-settings-branches-write.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `settings-branches`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts`): `ADMIN.SETTINGS_BRANCHES.UPDATED`.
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
- **In-Scope**: 2 HTTP routes under `/api/v1/admin/settings/branches`: `GET /`, `PUT /:branchId`.
- **Owned Table**: `public.admin_branch_settings` (read-joins `public.branches`, writes `public.audit_logs` & `public.outbox_events`).
- **Non-Scope**: Auth guards, idempotency interceptor, global exception filter, and outbox relay worker belong to host/`admin-core`. Zero sibling submodule imports (Rule 0A.2).
- Added `assertActor` (`401`), `public.audit_logs`, and Rule 50 `public.outbox_events` (`ADMIN.SETTINGS_BRANCHES.UPDATED`) on `PUT /:branchId`.
- Verified live PG `admin_branch_settings.status` is `public.admin_branch_settings_status_enum` (no duplicate indexes!); cast `abs.status::text` in `CASE` and `RETURNING`, and corrected stale unit test assertion.
- Added email regex validation for non-empty `email`/`supportEmail` (`400`), typed exceptions + PG error mapping (`23505->409` incl. `driverError.code`, `22P02/22003/23503/23514->400`, safe `500`), and replaced raw `InternalServerErrorException`.
- Added `, b.id ASC` deterministic tie-breaker, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)` on `PUT /:branchId`, `@IsIn(['json','rag'])`, envelope-preserving `GET /?format=rag`, extended RAG PII redaction (`address`, `managerName`, `manager`, `wifiPassword`), EN/HI Roman Hinglish locales (`6` err / `2` msg keys), and `contracts/required-core-contracts.json` (`7/7`).
- Host follow-ups (`⚠️`): durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, CI scanners. (`ADMIN.SETTINGS_BRANCHES.UPDATED` verified registered in `src/core/event-registry.constants.ts:177`.)
- **Unit 26 Fixes (v1.3.0)**: Added `ParseUUIDPipe` on `PUT :branchId`, extracted `ADMIN_SETTINGS_BRANCHES_EVENT_SCHEMA_VERSION` constant and bound `$6::int` in `writeOutboxEvent`.
- **Unit 28 Fixes (2026-12-26)**: Moved inline `FOR UPDATE` snapshot SQL from `service.ts` to `readRepository.findSettingsForUpdate`; added PII-free NestJS `Logger` `SETTINGS_BRANCHES_DB_ERROR` in `mapPgError`; added `branchid`/`branch_id` to RAG mapper `PII_KEYS_LOWER`; added nested RAG PII & EN/HI catalog parity tests; synced `CoreFeatureEntitlementGuard` & Devanagari HI docs.

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-settings-branches.spec.ts`.
- Fixtures (8-state catalog): `admin-settings-branches-8states.fixture.ts`, `admin-settings-branches-mock-scenarios.ts`.
- Harness: `admin-settings-branches.harness.ts`, `settings-branches.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `settings-branches/` under `src/backend-admin/admin-modules/admin-settings/`.
2. Wire inside `admin-settings.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (7/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 26 audit fixes: `ParseUUIDPipe` on `PUT :branchId`, outbox schema-version constant (`$6::int`), verified event registry line 177. |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
