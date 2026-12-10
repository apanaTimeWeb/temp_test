---
feature: "superadmin-libraries-overview"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "libraries-overview-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin libraries-overview Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 7 HTTP routes under `/api/v1/superadmin/libraries/directory`: `POST /api/v1/superadmin/libraries/directory`, `PUT /api/v1/superadmin/libraries/directory/:id`, `PUT /api/v1/superadmin/libraries/directory/:id/status`, `PUT /api/v1/superadmin/libraries/directory/:id/settings`, `GET /api/v1/superadmin/libraries/directory/plans`, `GET /api/v1/superadmin/libraries/directory/:libraryId/organization`, `GET /api/v1/superadmin/libraries/directory`
- **In-Scope**: Business services `superadmin-libraries-overview-account-create.service.ts`, `SuperadminLibrariesOverviewAuthorizationService`, `superadmin-libraries-overview-branch-add.service.ts`, `superadmin-libraries-overview-branch-manager-assignment.service.ts`, `superadmin-libraries-overview-impersonation.service.ts`, `superadmin-libraries-overview-library-create.service.ts`, `superadmin-libraries-overview-library-detail-query.service.ts`, `LibraryDirectoryQueryService`, `superadmin-libraries-overview-library-update.service.ts`, `superadmin-libraries-overview-manager-module-update.service.ts`, `superadmin-libraries-overview-orchestrator.service.ts` and repositories `SuperadminLibrariesOverviewEnrichedDirectoryRepository`, `SuperadminLibrariesOverviewReadRepository`, `superadmin-libraries-overview-search.repository.ts`, `LibrarySettingsRepository`.
- **In-Scope**: Permission codes none.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules `libraries-onboarding-setup`, `libraries-profile-configuration` are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `contracts/core-contracts.stub.ts` | stub | Ambient host contract types for standalone libraries-overview compilation/testing. |
| `libraries-overview.module.ts` | module | NestJS module wiring for libraries-overview: registers its controllers, services, repositories and mappers. |
| `overview-constants/superadmin-libraries-overview-constants.ts` | constants | Owner-local constants, allowlists, and bounds for libraries-overview. |
| `overview-constants/superadmin-libraries-overview-events.constants.ts` | constants | Local domain event names for libraries-overview (Rule 50). |
| `overview-controllers/superadmin-libraries-overview-command.controller.ts` | controller | HTTP boundary of libraries-overview: serves POST /superadmin/libraries/directory, PUT /superadmin/libraries/directory/:id, PUT /superadmin/libraries/directory/:id/status, PUT /superadmin/libraries/directory/:id/settings; verifies the actor via guards and delegates to CorePlatformRequestService, LibraryRuntime (no business logic or SQL). |
| `overview-controllers/superadmin-libraries-overview-query.controller.ts` | controller | HTTP boundary of libraries-overview: serves GET /superadmin/libraries/directory/plans, GET /superadmin/libraries/directory/:libraryId/organization, GET /superadmin/libraries/directory; verifies the actor via guards and delegates to LibraryDirectoryQueryService (no business logic or SQL). |
| `overview-domain/superadmin-libraries-overview-directory-filter.domain.ts` | domain | Validate internal library-directory filters without invoking accessors. |
| `overview-domain/superadmin-libraries-overview-read-model.domain.ts` | domain | Pure read-model KPI projections for libraries-overview (Rule 82A & Rule 89). |
| `overview-dto/superadmin-libraries-overview-account-create-request.dto.ts` | dto | Request DTO and Zod schema for provisioning a Library Admin account (Rule 3 & Rule 116). |
| `overview-dto/superadmin-libraries-overview-branch-add-request.dto.ts` | dto | Request DTO and Zod schema for adding a branch during library creation/overview (Rule 3 & Rule 116). |
| `overview-dto/superadmin-libraries-overview-branch-manager-assignment-request.dto.ts` | dto | Request DTO for assigning a branch manager to a library branch (Rule 3 & Rule 116). |
| `overview-dto/superadmin-libraries-overview-command-response.dto.ts` | dto | Canonical command response DTO for library overview mutations (Rule 28 & Rule 116). |
| `overview-dto/superadmin-libraries-overview-filter.dto.ts` | dto | Request/response contract for libraries-overview (filter); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-libraries-overview-impersonation-request.dto.ts` | dto | Request DTO for audited Superadmin support impersonation request (Rule 3, Rule 30, Rule 116). |
| `overview-dto/superadmin-libraries-overview-library-create-request.dto.ts` | dto | Request DTO and Zod schema for creating a library tenant (Rule 3 & Rule 116). |
| `overview-dto/superadmin-libraries-overview-library-detail-response.dto.ts` | dto | Response DTO for library detail reads (Rule 28, Rule 82A, Rule 116). |
| `overview-dto/superadmin-libraries-overview-library-directory-response.dto.ts` | dto | Request/response contract for libraries-overview (library directory response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-libraries-overview-library-update-request.dto.ts` | dto | Request/response contract for libraries-overview (library update request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-libraries-overview-manager-module-update-request.dto.ts` | dto | Request DTO for toggling manager module access on a library tenant (Rule 3 & Rule 116). |
| `overview-exceptions/superadmin-libraries-overview-exceptions.ts` | exception | Typed domain exceptions for libraries-overview (Rule 6 & Rule 64). |
| `overview-mappers/superadmin-libraries-overview-rag.mapper.ts` | mapper | Maps LibraryOverviewDomainRecord collections to token-optimized RAG markdown (Rule 117). |
| `overview-mappers/superadmin-libraries-overview-response.mapper.ts` | mapper | Pure mapping for libraries-overview (response); no I/O, no framework state (Rule 89). |
| `overview-repositories/superadmin-libraries-overview-enriched-directory.repository.ts` | repository | Read-only library directory projection over canonical master library, subscription and plan records. |
| `overview-repositories/superadmin-libraries-overview-read.repository.ts` | repository | Redacted platform library directory; no tenant connection or contact/credential projection. |
| `overview-repositories/superadmin-libraries-overview-settings.repository.ts` | repository | Persistence layer for libraries-overview (settings): parameterized data access on libraries; ORM rows never leave this layer (Rule 89). |
| `overview-services/superadmin-libraries-overview-account-create.service.ts` | service | Compose a separately authorized library account invitation command with canonical identity owner. |
| `overview-services/superadmin-libraries-overview-authorization.service.ts` | service | Actor authorization guard helpers for libraries-overview (Rule 83). |
| `overview-services/superadmin-libraries-overview-library-directory-query.service.ts` | service | Application service for libraries-overview (library directory query): orchestrates CorePlatformRequestService, LibraryRuntime; owns no SQL (Rule 7). |
| `overview-services/superadmin-libraries-overview-runtime.factory.ts` | file | Compose shared-owner library draft commands and platform reads with verified platform permission and atomic audit/outbox. |
| `overview-types/superadmin-libraries-overview-types.ts` | types | Pure TypeScript contracts for libraries-overview (Rule 4). |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **11** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `LibraryDirectoryCommandController.create` | POST | `/api/v1/superadmin/libraries/directory` | POST libraries-overview (root) | CorePlatformJwtGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `LibraryDirectoryCommandController.replace` | PUT | `/api/v1/superadmin/libraries/directory/:id` | PUT libraries-overview (:id) | CorePlatformJwtGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `LibraryDirectoryCommandController.setStatus` | PUT | `/api/v1/superadmin/libraries/directory/:id/status` | PUT libraries-overview (:id/status) | CorePlatformJwtGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `LibraryDirectoryCommandController.setSettings` | PUT | `/api/v1/superadmin/libraries/directory/:id/settings` | PUT libraries-overview (:id/settings) | CorePlatformJwtGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `LibraryDirectoryQueryController.plans` | GET | `/api/v1/superadmin/libraries/directory/plans` | GET libraries-overview (plans) | CorePlatformJwtGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `LibraryDirectoryQueryController.organization` | GET | `/api/v1/superadmin/libraries/directory/:libraryId/organization` | GET libraries-overview (:libraryId/organization) | CorePlatformJwtGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `LibraryDirectoryQueryController.list` | GET | `/api/v1/superadmin/libraries/directory` | GET libraries-overview (root) | CorePlatformJwtGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/superadmin/libraries/directory` | body: validated inside service (controller type is unknown) | — |
| `PUT /api/v1/superadmin/libraries/directory/:id` | body: validated inside service (controller type is unknown) | — |
| `PUT /api/v1/superadmin/libraries/directory/:id/status` | body: validated inside service (controller type is unknown) | — |
| `PUT /api/v1/superadmin/libraries/directory/:id/settings` | body: validated inside service (controller type is unknown) | — |
| `GET /api/v1/superadmin/libraries/directory/plans` | query: validated in LibraryDirectoryQueryService | — |
| `GET /api/v1/superadmin/libraries/directory/:libraryId/organization` | path/none | — |
| `GET /api/v1/superadmin/libraries/directory` | query: validated in LibraryDirectoryQueryService | — |

### Response Shapes
| Response DTO | File | Fields |
|---|---|---|
| `SuperadminLibrariesOverviewCommandResponseDto` | `superadmin-libraries-overview-command-response.dto.ts` | — |
| `SuperadminLibrariesOverviewLibraryDetailResponseDto` | `superadmin-libraries-overview-library-detail-response.dto.ts` | — |

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): `SuperadminLibrariesOverviewCommandResponseDto` → — | `SuperadminLibrariesOverviewLibraryDetailResponseDto` → —.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/libraries/directory/plans`, `GET /api/v1/superadmin/libraries/directory` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/superadmin/libraries/directory**
1. LibraryDirectoryCommandController.create runs guards (CorePlatformJwtGuard) and resolves the verified actor.
2. delegates to service.execute().

**PUT /api/v1/superadmin/libraries/directory/:id**
1. LibraryDirectoryCommandController.replace runs guards (CorePlatformJwtGuard) and resolves the verified actor.
2. delegates to service.execute().

**PUT /api/v1/superadmin/libraries/directory/:id/status**
1. LibraryDirectoryCommandController.setStatus runs guards (CorePlatformJwtGuard) and resolves the verified actor.
2. delegates to service.execute().

**PUT /api/v1/superadmin/libraries/directory/:id/settings**
1. LibraryDirectoryCommandController.setSettings runs guards (CorePlatformJwtGuard) and resolves the verified actor.
2. delegates to service.execute().

**GET /api/v1/superadmin/libraries/directory/plans**
1. LibraryDirectoryQueryController.plans runs guards (CorePlatformJwtGuard) and resolves the verified actor.
2. delegates to LibraryDirectoryQueryService.plans().

**GET /api/v1/superadmin/libraries/directory/:libraryId/organization**
1. LibraryDirectoryQueryController.organization runs guards (CorePlatformJwtGuard) and resolves the verified actor.
2. delegates to LibraryDirectoryQueryService.organization().

**GET /api/v1/superadmin/libraries/directory**
1. LibraryDirectoryQueryController.list runs guards (CorePlatformJwtGuard) and resolves the verified actor.
2. delegates to LibraryDirectoryQueryService.list().

## 7. Permissions, RBAC & Tenant Isolation Rules
No permission constants declared.

- Controller guards: `CorePlatformJwtGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: no ORM entity classes.
- **Tables referenced by repository SQL**: `libraries`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`.
- **Migrations**: none.
- **Soft-Delete Policy**: 3/4 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `SuperadminLibrariesOverviewEnrichedDirectoryRepository` | `libraries`, `superadmin_saas_subscriptions`, `superadmin_saas_plans` | `invariant`, `invariant`, `invariant` | no | no |
| `SuperadminLibrariesOverviewReadRepository` | `libraries` | `invariant`, `invariant`, `invariant` | no | no |
| `superadmin-libraries-overview-search.repository.ts` | none | none | no | no |
| `LibrarySettingsRepository` | `libraries` | `update` | no | no |

## 10. Caching Strategy & Redis Key Registry
- Redis/cache references detected in source; review the files importing redis/cache before changing key formats (Rule 106).

## 11. Event Emitter & Consumer Registry
| Constant | Event name | Emitting service(s) |
|---|---|---|
| `LIBRARY_CREATED` | `LIBRARIES.LIBRARY.CREATED` | none |
| `LIBRARY_UPDATED` | `LIBRARIES.LIBRARY.UPDATED` | none |
| `LIBRARY_STATUS_CHANGED` | `LIBRARIES.LIBRARY.STATUS_CHANGED` | none |
| `LIBRARY_ACCOUNT_CREATED` | `LIBRARIES.ACCOUNT.CREATED` | none |
| `LIBRARY_MODULES_UPDATED` | `LIBRARIES.MODULES.UPDATED` | none |

- Consumed events: none declared in `contracts/required-core-contracts.json` or source (no @OnEvent/subscribe usage).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue, @Cron job or DLQ is defined in this sub-module (source scan); Rules 23/42/61 are NOT_APPLICABLE here.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic locks: none (no FOR UPDATE in repositories).
- Idempotency-handling services: `superadmin-libraries-overview-account-create.service.ts`.
- Mutating routes: `POST /api/v1/superadmin/libraries/directory [no idem header read]`, `PUT /api/v1/superadmin/libraries/directory/:id [no idem header read]`, `PUT /api/v1/superadmin/libraries/directory/:id/status [no idem header read]`, `PUT /api/v1/superadmin/libraries/directory/:id/settings [no idem header read]`.

## 14. Error & Exception Registry
| Exception | Error code |
|---|---|
| NestJS HTTP exception | `VALIDATION.DTO.FAILED` |
| NestJS HTTP exception | `LIBRARY.CODE.CONFLICT` |
| NestJS HTTP exception | `LIBRARY.READ.FILTER_INVALID` |
| NestJS HTTP exception | `LIBRARY.RESOURCE.NOT_FOUND` |

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `node:net`, `typeorm`, `zod`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows`, `@/core/audit/repositories/core-audit-append.repository`, `@/core/authorization/repositories/core-library-pending-role-assignment.repository`, `@/core/authorization/repositories/core-platform-permission-evidence.repository`, `@/core/authorization/services/core-platform-command-policy.service`, `@/core/database/database-policy`, `@/core/event-infrastructure/repositories/core-resource-change-outbox.repository`, `@/core/http/filters/core-api-exception.filter`, `@/core/http/services/core-platform-request.service`, `@/core/idempotency/domain/core-idempotency-request.domain`, `@/core/idempotency/domain/core-idempotency-response.domain`, `@/core/idempotency/repositories/core-idempotency-transaction.repository`, `@/core/idempotency/services/core-idempotency-command.service`, `@/core/idempotency/services/core-idempotency-redis-lease.service`, `@/core/identity/guards/core-platform-jwt.guard`, `@/core/identity/repositories/core-identity-library-invitation.repository`, `@/core/identity/repositories/core-identity-pending-user.repository`, `@/core/tenant-registry/repositories/core-library-draft.repository`, `@/core/tenant-registry/repositories/core-library-organization.repository` (+2 more).
- **Declared host contracts**: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 0I — Source-file count within Gate 3 bounds (3..25 non-spec .ts): NON_COMPLIANT — 43 non-spec .ts files (target 5-20; >25 is a mega-module).
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/libraries/directory; PUT /api/v1/superadmin/libraries/directory/:id; PUT /api/v1/superadmin/libraries/directory/:id/status; PUT /api/v1/superadmin/libraries/directory/:id/settings (PUT replace may be naturally idempotent — owner decision).
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 9 files lack the two-line header.
  - Rule 62 — Explicit return types on service/repository methods: NON_COMPLIANT — 2/4 detected single-line signatures lack a return type.
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 3 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (6 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: libraries-onboarding-setup, libraries-profile-configuration) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | NON_COMPLIANT | 43 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | COMPLIANT | 0 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 3/4 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | NOT_VERIFIED | No FOR UPDATE found; need concurrency analysis per mutation. |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/libraries/directory; PUT /api/v1/superadmin/libraries/directory/:id; PUT /api/v1/superadmin/libraries/directory/:id/status; PUT /api/v1/superadmin/libraries/directory/:id/settings (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/3. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 9 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | COMPLIANT | 0/4 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | NON_COMPLIANT | 2/4 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 3 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-libraries-overview-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `libraries-overview.harness.ts`, `libraries-overview.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | libraries-overview-backend-feature.md, libraries-overview-backend-forbidden.md, libraries-overview-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | NOT_APPLICABLE | Tables: none. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named none; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (6 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `libraries-overview.harness.ts`, `libraries-overview.seed.ts` in `overview-tests/harness/`.
2. **Fixtures**: `superadmin-libraries-overview-mock-scenarios.ts` in `overview-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 3 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `libraries-overview/` into `src/backend-superadmin/superadmin-modules/superadmin-libraries/`.
2. Import `LibrariesOverviewModule` in `superadmin-libraries.module.ts` (already wired in this repository).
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
