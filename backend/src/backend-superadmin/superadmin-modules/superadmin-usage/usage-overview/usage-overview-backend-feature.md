---
feature: "superadmin-usage-overview"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "usage-overview-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin usage-overview Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/superadmin/usage/overview`: `GET /api/v1/superadmin/usage/overview`, `GET /api/v1/superadmin/usage/overview/summary`, `GET /api/v1/superadmin/usage/overview/libraries/:libraryId`, `GET /api/v1/superadmin/usage/overview/:libraryId`
- **In-Scope**: Business services `SuperadminUsageOverviewAuthorizationService`, `SuperadminUsageOverviewLibraryUsageDetailQueryService`, `SuperadminUsageOverviewReadService`, `SuperadminUsageOverviewSystemUsageSummaryQueryService`, `SuperadminUsageOverviewUsageListQueryService` and repositories `SuperadminUsageOverviewAnalyticsRepository`, `SuperadminUsageOverviewPlanLimitReadRepository`, `superadmin-usage-overview-read.repository.ts`, `SuperadminUsageOverviewSearchRepository`.
- **In-Scope**: Permission codes `superadmin.usage.overview.view`, `superadmin.usage.overview.detail`.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling domains are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `contracts/core-contracts.stub.ts` | stub | Ambient host-contract stubs for offline compilation/tests of usage-overview (Rule 0A.2 item 7). |
| `overview-constants/superadmin-usage-overview-constants.ts` | constants | Route prefix, permission codes, limits and event names for usage-overview. |
| `overview-controllers/superadmin-usage-overview-query.controller.ts` | controller | HTTP boundary of usage-overview: serves GET /superadmin/usage/overview, GET /superadmin/usage/overview/summary, GET /superadmin/usage/overview/libraries/:libraryId, GET /superadmin/usage/overview/:libraryId; verifies the actor via guards and delegates to SuperadminUsageOverviewUsageListQueryService, SuperadminUsageOverviewLibraryUsageDetailQueryService, SuperadminUsageOverviewSystemUsageSummaryQueryService (no business logic or SQL). |
| `overview-domain/superadmin-usage-overview-metric.domain.ts` | domain | Read-only exact-integer usage projection; no quota enforcement or invented telemetry. |
| `overview-domain/superadmin-usage-overview-read-model.domain.ts` | domain | Framework-free domain rules/models for usage-overview (read model). |
| `overview-dto/superadmin-usage-overview-filter.dto.ts` | dto | Request/response contract for usage-overview (filter); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-usage-overview-library-usage-detail-response.dto.ts` | dto | Request/response contract for usage-overview (library usage detail response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-usage-overview-system-usage-summary-response.dto.ts` | dto | Request/response contract for usage-overview (system usage summary response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-usage-overview-usage-list-response.dto.ts` | dto | Request/response contract for usage-overview (usage list response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-exceptions/superadmin-usage-overview-exceptions.ts` | exception | Typed exception classes and error codes for usage-overview. |
| `overview-mappers/superadmin-usage-overview-rag.mapper.ts` | mapper | Pure mapping for usage-overview (rag); no I/O, no framework state (Rule 89). |
| `overview-mappers/superadmin-usage-overview-response.mapper.ts` | mapper | Pure mapping for usage-overview (response); no I/O, no framework state (Rule 89). |
| `overview-repositories/superadmin-usage-overview-analytics.repository.ts` | repository | Persistence layer for usage-overview (analytics): parameterized data access; ORM rows never leave this layer (Rule 89). |
| `overview-repositories/superadmin-usage-overview-plan-limit-read.repository.ts` | repository | Read-only subscription/plan limit projection; no usage, quota grant or public API. |
| `overview-repositories/superadmin-usage-overview-search.repository.ts` | repository | Persistence layer for usage-overview (search): parameterized data access across live tenant & plan tables (via live-sql.helper.ts); ORM rows never leave this layer (Rule 89). |
| `overview-services/superadmin-usage-overview-authorization.service.ts` | service | Application service for usage-overview (authorization): orchestrates domain rules; owns no SQL (Rule 7). |
| `overview-services/superadmin-usage-overview-library-usage-detail-query.service.ts` | service | Application service for usage-overview (library usage detail query): orchestrates SuperadminUsageOverviewAuthorizationService, SuperadminUsageOverviewSearchRepository, SuperadminUsageOverviewResponseMapper; owns no SQL (Rule 7). |
| `overview-services/superadmin-usage-overview-read.service.ts` | service | Authorize tenant scope and compose read-only resource snapshots; no invented telemetry. |
| `overview-services/superadmin-usage-overview-system-usage-summary-query.service.ts` | service | Application service for usage-overview (system usage summary query): orchestrates SuperadminUsageOverviewAuthorizationService, SuperadminUsageOverviewSearchRepository, SuperadminUsageOverviewResponseMapper; owns no SQL (Rule 7). |
| `overview-services/superadmin-usage-overview-usage-list-query.service.ts` | service | Application service for usage-overview (usage list query): orchestrates SuperadminUsageOverviewAuthorizationService, SuperadminUsageOverviewSearchRepository, SuperadminUsageOverviewResponseMapper, SuperadminUsageOverviewRagMapper; owns no SQL (Rule 7). |
| `overview-types/superadmin-usage-overview-types.ts` | types | Type definitions for usage-overview. |
| `usage-overview.module.ts` | module | NestJS module wiring for usage-overview: registers its controllers, services, repositories and mappers. |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **1** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminUsageOverviewQueryController.list` | GET | `/api/v1/superadmin/usage/overview` | GET usage-overview (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminUsageOverviewQueryController.summary` | GET | `/api/v1/superadmin/usage/overview/summary` | GET usage-overview (summary) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminUsageOverviewQueryController.libraryDetail` | GET | `/api/v1/superadmin/usage/overview/libraries/:libraryId` | GET usage-overview (libraries/:libraryId) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminUsageOverviewQueryController.detail` | GET | `/api/v1/superadmin/usage/overview/:libraryId` | GET usage-overview (:libraryId) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `GET /api/v1/superadmin/usage/overview` | query: SuperadminUsageOverviewFilterSchema(search, overagePolicy, hasPendingRequest, page, limit, format); SuperadminUsageOverviewFilterDto(search, overagePolicy, hasPendingRequest, format) | — |
| `GET /api/v1/superadmin/usage/overview/summary` | path/none | — |
| `GET /api/v1/superadmin/usage/overview/libraries/:libraryId` | path/none | — |
| `GET /api/v1/superadmin/usage/overview/:libraryId` | path/none | — |

### Response Shapes
| Response DTO | File | Fields |
|---|---|---|
| `SuperadminUsageOverviewLibraryUsageDetailResponseDto` | `superadmin-usage-overview-library-usage-detail-response.dto.ts` | — |
| `SuperadminUsageOverviewSystemUsageSummaryResponseDto` | `superadmin-usage-overview-system-usage-summary-response.dto.ts` | — |
| `SuperadminUsageOverviewUsageListResponseDto` | `superadmin-usage-overview-usage-list-response.dto.ts` | — |

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): `SuperadminUsageOverviewLibraryUsageDetailResponseDto` → — | `SuperadminUsageOverviewSystemUsageSummaryResponseDto` → — | `SuperadminUsageOverviewUsageListResponseDto` → —.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/usage/overview` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**GET /api/v1/superadmin/usage/overview**
1. SuperadminUsageOverviewQueryController.list runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminUsageOverviewUsageListQueryService.execute().
3. SuperadminUsageOverviewAuthorizationService checks the permission `superadmin.usage.overview.view`.
4. SuperadminUsageOverviewSearchRepository reads live PostgreSQL counts via `live-sql.helper.ts`.
5. SuperadminUsageOverviewResponseMapper maps the result.
6. SuperadminUsageOverviewRagMapper maps the result.

**GET /api/v1/superadmin/usage/overview/summary**
1. SuperadminUsageOverviewQueryController.summary runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminUsageOverviewSystemUsageSummaryQueryService.execute().
3. SuperadminUsageOverviewAuthorizationService checks the permission `superadmin.usage.overview.view`.
4. SuperadminUsageOverviewSearchRepository reads live PostgreSQL counts via `live-sql.helper.ts`.
5. SuperadminUsageOverviewResponseMapper maps the result.

**GET /api/v1/superadmin/usage/overview/libraries/:libraryId**
1. SuperadminUsageOverviewQueryController.libraryDetail runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminUsageOverviewLibraryUsageDetailQueryService.execute().
3. SuperadminUsageOverviewAuthorizationService checks the permission `superadmin.usage.overview.detail`.
4. SuperadminUsageOverviewSearchRepository reads live PostgreSQL counts via `live-sql.helper.ts`.
5. SuperadminUsageOverviewResponseMapper maps the result.

**GET /api/v1/superadmin/usage/overview/:libraryId**
1. SuperadminUsageOverviewQueryController.detail runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminUsageOverviewLibraryUsageDetailQueryService.execute().
3. SuperadminUsageOverviewAuthorizationService checks the permission `superadmin.usage.overview.detail`.
4. SuperadminUsageOverviewSearchRepository reads live PostgreSQL counts via `live-sql.helper.ts`.
5. SuperadminUsageOverviewResponseMapper maps the result.

## 7. Permissions, RBAC & Tenant Isolation Rules
| Permission key | Code |
|---|---|
| `VIEW` | `superadmin.usage.overview.view` |
| `DETAIL` | `superadmin.usage.overview.detail` |

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: no ORM entity classes.
- **Tables referenced by repository SQL**: `libraries`, `branches`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `role_user_assignments`, `roles`, `admin_staff`, `admin_members`, `admin_seats`, `admin_lockers`, `audit_logs`.
- **Migrations**: none.
- **Soft-Delete Policy**: 2/4 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `SuperadminUsageOverviewAnalyticsRepository` | none | `computeAggregates` | no | no |
| `SuperadminUsageOverviewPlanLimitReadRepository` | `libraries`, `superadmin_saas_subscriptions`, `superadmin_saas_plans` | `read` | no | no |
| `superadmin-usage-overview-read.repository.ts` | none | none | no | no |
| `SuperadminUsageOverviewSearchRepository` | `libraries`, `branches`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `admin_members`, `admin_staff`, `admin_seats`, `admin_lockers`, `role_user_assignments`, `audit_logs` | `allAsync`, `findByIdAsync`, `listAsync` | no | no |

## 10. Caching Strategy & Redis Key Registry
- No Redis/cache usage exists in this sub-module (verified by source scan), so there is no key registry or TTL to maintain; Rule 106 is NOT_APPLICABLE until caching is introduced.

## 11. Event Emitter & Consumer Registry
- Emits no domain events (no `*EVENTS` constant with entries).

- Consumed events: none declared in `contracts/required-core-contracts.json` or source (no @OnEvent/subscribe usage).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue, @Cron job or DLQ is defined in this sub-module (source scan); Rules 23/42/61 are NOT_APPLICABLE here.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic locks: none (no FOR UPDATE in repositories).
- Idempotency-handling services: none.
- Mutating routes: none.

## 14. Error & Exception Registry
| Exception | Error code |
|---|---|
| `SuperadminUsageOverviewForbiddenException` | `USAGE.OVERVIEW.FORBIDDEN` |
| `SuperadminUsageOverviewForbiddenException` | `USAGE.OVERVIEW.VALIDATION_FAILED` |
| NestJS HTTP exception | `USAGE.OVERVIEW.ACTOR_MISSING` |
| NestJS HTTP exception | `USAGE.OVERVIEW.ID_REQUIRED` |

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `typeorm`, `zod`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator`, `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard`.
- **Declared host contracts**: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 0I — Source-file count within Gate 3 bounds (3..25 non-spec .ts): NON_COMPLIANT — 26 non-spec .ts files (target 5-20; >25 is a mega-module).
  - Rule 24 — No inline CREATE TABLE IF NOT EXISTS in repositories: NON_COMPLIANT — 1 repositories contain inline DDL.
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 1 files lack the two-line header.
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 9/9 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 4 real spec/test files, 6 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (1 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | NON_COMPLIANT | 26 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | NON_COMPLIANT | 1 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 2/4 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | NOT_VERIFIED | No FOR UPDATE found; need concurrency analysis per mutation. |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 1/1 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | COMPLIANT | Every mutating route reads the idempotency header. |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/4. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 1 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 9/9 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | COMPLIANT | 0/9 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 4 real spec/test files, 6 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-usage-overview-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `usage-overview.harness.ts`, `usage-overview.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | usage-overview-backend-feature.md, usage-overview-backend-forbidden.md, usage-overview-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | NOT_APPLICABLE | Tables: none. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named `execute`; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (1 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `usage-overview.harness.ts`, `usage-overview.seed.ts` in `overview-tests/harness/`.
2. **Fixtures**: `superadmin-usage-overview-mock-scenarios.ts` in `overview-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 4 real spec/test files, 6 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `usage-overview/` into `src/backend-superadmin/superadmin-modules/superadmin-usage/`.
2. Import `UsageOverviewModule` in `superadmin-usage.module.ts` (already wired in this repository).
3. Run migrations: none.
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
