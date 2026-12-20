---
feature: "superadmin-communication-notices"
owner_role: "superadmin"
module_version: "1.1.0"
api_contract_source: "communication-notices-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "UNIT_AND_PG_READONLY_VERIFIED (host/shared gates marked ⚠️)"
---

# Superadmin communication-notices Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 5 HTTP routes under `/api/v1/superadmin/communication/notices`: `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id`, `POST /:id/broadcast` (see `communication-notices-backend-contract.md`).
- **In-Scope**: Business services `superadmin-communication-notices-authorization.service.ts`, `SuperadminCommunicationNoticesCommandService`, `superadmin-communication-notices-execution-authorization.service.ts`, `superadmin-communication-notices-notice-broadcast.service.ts`, `superadmin-communication-notices-notice-create.service.ts`, `superadmin-communication-notices-notice-delete.service.ts`, `superadmin-communication-notices-notice-detail-query.service.ts`, `superadmin-communication-notices-notice-list-query.service.ts`, `superadmin-communication-notices-notice-update.service.ts`, `SuperadminCommunicationNoticesQueryService`, `SuperadminCommunicationNoticesService` and repositories `SuperadminCommunicationNoticesOverviewRepository`, `SuperadminCommunicationNoticesReadRepository`, `superadmin-communication-notices-search.repository.ts`, `superadmin-communication-notices-transaction.repository.ts`, `SuperadminCommunicationNoticesWriteRepository`; owned tables `superadmin_communication_notice_audiences`, `superadmin_communication_notices`.
- **In-Scope**: Permission codes none.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules none are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `communication-notices.module.ts` | module | NestJS module wiring for communication-notices: registers its controllers, services, repositories and mappers. |
| `notices-controllers/superadmin-communication-notices-command.controller.ts` | controller | HTTP boundary of communication-notices: serves POST /superadmin/communication/notices; verifies the actor via guards and delegates to SuperadminCommunicationNoticesService (no business logic or SQL). |
| `notices-controllers/superadmin-communication-notices-query.controller.ts` | controller | HTTP boundary of communication-notices: serves GET /superadmin/communication/notices; verifies the actor via guards and delegates to SuperadminCommunicationNoticesService (no business logic or SQL). |
| `notices-domain/superadmin-communication-notices-metadata.domain.ts` | domain | Pure Superadmin notice input validation; not a host DTO or authorization decision. |
| `notices-domain/superadmin-communication-notices-snapshot.domain.ts` | domain | Validate stored notice metadata and bounded internal read/write inputs, not audience or public DTOs. |
| `notices-migrations/1796477800001-SuperadminCommunicationNotices-CreateConditionalNotices.ts` | migration | TypeORM migration for communication-notices: 1796477800001 SuperadminCommunicationNotices CreateConditionalNotices.ts. |
| `notices-migrations/1796479500001-SuperadminCommunicationNoticesNoticeAudience-CreateConditional.ts` | migration | Transactional, unregistered conditional DDL; fail closed on every write. |
| `notices-repositories/superadmin-communication-notices-notice-audience.entity.ts` | entity | Unregistered persistence candidate only; no audience, dispatch, logging or access authority. |
| `notices-repositories/superadmin-communication-notices-notice.entity.ts` | entity | Conditional owner-local notice metadata; not a cross-role notice authority. |
| `notices-repositories/superadmin-communication-notices-overview.repository.ts` | repository | Persists and queries superadmin communication notices in PostgreSQL. |
| `notices-repositories/superadmin-communication-notices-read.repository.ts` | repository | Consistent read-only PostgreSQL queries for internal communication notices with soft-delete filtering. |
| `notices-repositories/superadmin-communication-notices-transaction.repository.ts` | repository | Assert the owner transaction identity, isolation and write/read mode before any notice SQL. |
| `notices-repositories/superadmin-communication-notices-write.repository.ts` | repository | Conditional metadata-only CAS persistence; deployed migration still blocks writes until owner activation. |
| `notices-services/superadmin-communication-notices-command.service.ts` | service | Conditional metadata command composition; host must provide verified transaction-bound authorization, retry and audit/outbox. |
| `notices-services/superadmin-communication-notices-query.service.ts` | service | Internal platform metadata queries with authorization before and after one bounded consistent read transaction. |
| `notices-services/superadmin-communication-notices-runtime.factory.ts` | file | Bind internal notice metadata services to verified platform identity and shared retry/audit/outbox; no public route or audience authority. |
| `notices-services/superadmin-communication-notices.service.ts` | service | Application service for communication-notices (communication notices): orchestrates SuperadminCommunicationNoticesOverviewRepository; owns no SQL (Rule 7). |
| `notices-types/superadmin-communication-notices-record.types.ts` | types | Shared domain record type for communication-notices. |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **31** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminCommunicationNoticesCommandController.publish` | POST | `/api/v1/superadmin/communication/notices` | POST communication-notices (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminCommunicationNoticesQueryController.list` | GET | `/api/v1/superadmin/communication/notices` | GET communication-notices (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/superadmin/communication/notices` | body: validated inside SuperadminCommunicationNoticesService (controller type is unknown) | — |
| `GET /api/v1/superadmin/communication/notices` | query: validated in SuperadminCommunicationNoticesService | — |

### Response Shapes
Response bodies are produced by mapper classes `superadmin-communication-notices-notice.mapper.ts`, `superadmin-communication-notices-rag.mapper.ts`, `superadmin-communication-notices-response.mapper.ts`; no standalone response DTO interface was detected.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): see mapper files above.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/communication/notices` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/superadmin/communication/notices**
1. SuperadminCommunicationNoticesCommandController.publish runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminCommunicationNoticesService.publish().
3. SuperadminCommunicationNoticesOverviewRepository reads/writes `superadmin_communication_notices_records`.

**GET /api/v1/superadmin/communication/notices**
1. SuperadminCommunicationNoticesQueryController.list runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminCommunicationNoticesService.list().
3. SuperadminCommunicationNoticesOverviewRepository reads/writes `superadmin_communication_notices_records`.

## 7. Permissions, RBAC & Tenant Isolation Rules
No permission constants declared.

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: `SuperadminCommunicationNoticesNoticeAudienceEntity` → `superadmin_communication_notice_audiences`, `SuperadminCommunicationNoticesNoticeEntity` → `superadmin_communication_notices`.
- **Tables referenced by repository SQL**: `superadmin_communication_notices_records`, `superadmin_communication_notices`, `changed`.
- **Migrations**: `1796477800001-SuperadminCommunicationNotices-CreateConditionalNotices.ts`, `1796479500001-SuperadminCommunicationNoticesNoticeAudience-CreateConditional.ts`.
- **Soft-Delete Policy**: 4/5 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `SuperadminCommunicationNoticesOverviewRepository` | `superadmin_communication_notices_records` | `findAllAsync`, `saveAsync` | no | yes (test-only path; do not rely on it in production) |
| `SuperadminCommunicationNoticesReadRepository` | `superadmin_communication_notices` | `findPage`, `findById` | no | no |
| `superadmin-communication-notices-search.repository.ts` | none | none | no | no |
| `superadmin-communication-notices-transaction.repository.ts` | none | none | no | no |
| `SuperadminCommunicationNoticesWriteRepository` | `superadmin_communication_notices`, `changed` | `invariant`, `active` | yes | no |

## 10. Caching Strategy & Redis Key Registry
- Redis/cache references detected in source; review the files importing redis/cache before changing key formats (Rule 106).

## 11. Event Emitter & Consumer Registry
- Emits no domain events (no `*EVENTS` constant with entries).

- Consumed events: none declared in `contracts/required-core-contracts.json` or source (no @OnEvent/subscribe usage).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue, @Cron job or DLQ is defined in this sub-module (source scan); Rules 23/42/61 are NOT_APPLICABLE here.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic locks: `SuperadminCommunicationNoticesWriteRepository` use FOR UPDATE (Rule 41).
- Idempotency-handling services: `SuperadminCommunicationNoticesCommandService`.
- Mutating routes: `POST /api/v1/superadmin/communication/notices [no idem header read]`.

## 14. Error & Exception Registry
No dotted domain error codes were found in this sub-module; see `*-locales/` for message bundles.

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `node:net`, `typeorm`, `zod`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator`, `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard`, `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor`, `@/core/audit/repositories/core-audit-append.repository`, `@/core/authorization/repositories/core-platform-permission-evidence.repository`, `@/core/authorization/services/core-platform-command-policy.service`, `@/core/database/database-policy`, `@/core/entities/base-master.entity`, `@/core/event-infrastructure/repositories/core-resource-change-outbox.repository`, `@/core/idempotency/repositories/core-idempotency-transaction.repository`, `@/core/idempotency/services/core-idempotency-command.service`, `@/core/idempotency/services/core-idempotency-redis-lease.service`.
- **Declared host contracts**: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 0I — Source-file count within Gate 3 bounds (3..25 non-spec .ts): NON_COMPLIANT — 49 non-spec .ts files (target 5-20; >25 is a mega-module).
  - Rule 24 — No inline CREATE TABLE IF NOT EXISTS in repositories: NON_COMPLIANT — 1 repositories contain inline DDL.
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/communication/notices (PUT replace may be naturally idempotent — owner decision).
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 9 files lack the two-line header.
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 6/6 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 62 — Explicit return types on service/repository methods: NON_COMPLIANT — 2/6 detected single-line signatures lack a return type.
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 2 real spec/test files, 10 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: none) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | NON_COMPLIANT | 49 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | NON_COMPLIANT | 1 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 4/5 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | COMPLIANT | FOR UPDATE present in SuperadminCommunicationNoticesWriteRepository |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/communication/notices (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/1. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 9 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 6/6 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | NON_COMPLIANT | 2/6 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 2 real spec/test files, 10 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-communication-notices-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `communication-notices.harness.ts`, `communication-notices.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | communication-notices-backend-feature.md, communication-notices-backend-forbidden.md, communication-notices-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | COMPLIANT | Tables: `superadmin_communication_notice_audiences`, `superadmin_communication_notices`. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named none; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `communication-notices.harness.ts`, `communication-notices.seed.ts` in `notices-tests/harness/`.
2. **Fixtures**: `superadmin-communication-notices-mock-scenarios.ts` in `notices-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 2 real spec/test files, 10 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `communication-notices/` into `src/backend-superadmin/superadmin-modules/superadmin-communication/`.
2. Import `CommunicationNoticesModule` in `superadmin-communication.module.ts` (already wired in this repository).
3. Run migrations: `1796477800001-SuperadminCommunicationNotices-CreateConditionalNotices.ts`, `1796479500001-SuperadminCommunicationNoticesNoticeAudience-CreateConditional.ts`.
4. Verify host ConfigService/TypeORM DataSource and the declared host contracts (`SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`).

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate
| Gate item | Status |
|---|---|
| 1. Autonomous directory structure | COMPLIANT |
| 2. Zero cross-submodule imports | COMPLIANT |
| 3. Standalone test harness | COMPLIANT |
| 4. DTO & validation isolation (WET) | COMPLIANT |
| 5. Repository & query isolation | COMPLIANT |
| 6. Documentation trio present | COMPLIANT |
| 7. Frozen API contract / UI parity | NOT_VERIFIED |
| 8. Ambient stubs & manifest | COMPLIANT |
| 9. 8-state mock catalog | COMPLIANT |
| 10. AI portability (tsc standalone) | NOT_VERIFIED |

### Version Changelog
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-12-10 | AI Architect | Documentation regenerated from a static source scan; replaces earlier boilerplate. Not a release certification. |
| 1.1.0 | 2026-12-20 | Audit & Repair | Split 260L `overview.repository.ts` into `overview-helpers.ts` + `overview.repository.ts` (Rule 75); removed soft-delete resurrection (`deleted_at = NULL`) from `ON CONFLICT` and added `WHERE deleted_at IS NULL` guard returning `404`; added `deleted_at IS NULL` on `public.users` actor lookup and `ORDER BY updated_at DESC, id DESC LIMIT 200`; rejected empty update `{}` and concise validation issue messages; bound `SuperadminResponseInterceptor` on both controllers; added `errorCode`/`messageKey` on exceptions; populated EN/HI locales; updated `7/7` core contracts manifest (`DataSource` + 4 `COMMUNICATION.NOTICE.*` events); added live read-only PG integration test and refreshed docs. |
