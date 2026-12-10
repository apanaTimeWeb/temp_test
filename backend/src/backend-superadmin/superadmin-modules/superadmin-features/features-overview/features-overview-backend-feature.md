---
feature: "superadmin-features-overview"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "features-overview-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin features-overview Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/superadmin/features/overview`: `POST /api/v1/superadmin/features/overview/toggle`, `PUT /api/v1/superadmin/features/overview/plan-entitlements`, `POST /api/v1/superadmin/features/overview/simulate-guard`, `GET /api/v1/superadmin/features/overview`
- **In-Scope**: Business services `SuperadminFeaturesOverviewApiGuardSimulationService`, `SuperadminFeaturesOverviewAuthorizationService`, `SuperadminFeaturesOverviewCandidateProvider`, `SuperadminFeaturesOverviewPlanEntitlementUpdateService`, `SuperadminFeaturesOverviewPlatformModuleStateQueryService`, `SuperadminFeaturesOverviewPlatformToggleService` and repositories `superadmin-features-overview-read.repository.ts`, `SuperadminFeaturesOverviewSearchRepository`, `SuperadminFeaturesOverviewSnapshotReadRepository`, `superadmin-features-overview-write.repository.ts`; owned tables `superadmin_plan_feature_entitlements`, `superadmin_platform_feature_defaults`.
- **In-Scope**: Permission codes `superadmin.features.overview.view`, `superadmin.features.overview.platform_toggle`, `superadmin.features.overview.plan_entitlement.update`, `superadmin.features.overview.api_simulate`.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules `features-tenant-overrides` are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `contracts/core-contracts.stub.ts` | stub | Ambient host-contract stubs for offline compilation/tests of features-overview (Rule 0A.2 item 7). |
| `features-overview.module.ts` | module | NestJS module wiring for features-overview: registers its controllers, services, repositories and mappers. |
| `overview-constants/superadmin-features-overview-constants.ts` | constants | Route prefix, permission codes, limits and event names for features-overview. |
| `overview-constants/superadmin-features-overview-events.constants.ts` | constants | Route prefix, permission codes, limits and event names for features-overview. |
| `overview-controllers/superadmin-features-overview-command.controller.ts` | controller | HTTP boundary of features-overview: serves POST /superadmin/features/overview/toggle, PUT /superadmin/features/overview/plan-entitlements, POST /superadmin/features/overview/simulate-guard; verifies the actor via guards and delegates to SuperadminFeaturesOverviewPlatformToggleService, SuperadminFeaturesOverviewPlanEntitlementUpdateService, SuperadminFeaturesOverviewApiGuardSimulationService (no business logic or SQL). |
| `overview-controllers/superadmin-features-overview-query.controller.ts` | controller | HTTP boundary of features-overview: serves GET /superadmin/features/overview; verifies the actor via guards and delegates to SuperadminFeaturesOverviewPlatformModuleStateQueryService (no business logic or SQL). |
| `overview-domain/superadmin-features-overview-candidate-policy.domain.ts` | domain | Owner-local feature-governance candidate policy; not an RBAC permission check. |
| `overview-domain/superadmin-features-overview-plan-entitlement.domain.ts` | domain | Evaluate a plan-specific candidate snapshot; never issue a permission or grant. |
| `overview-domain/superadmin-features-overview-read-model.domain.ts` | domain | Framework-free domain rules/models for features-overview (read model). |
| `overview-dto/superadmin-features-overview-api-guard-simulation-request.dto.ts` | dto | Request/response contract for features-overview (api guard simulation request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-features-overview-command-response.dto.ts` | dto | Request/response contract for features-overview (command response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-features-overview-filter.dto.ts` | dto | Request/response contract for features-overview (filter); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-features-overview-plan-entitlement-update-request.dto.ts` | dto | Request/response contract for features-overview (plan entitlement update request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-features-overview-platform-module-state-response.dto.ts` | dto | Request/response contract for features-overview (platform module state response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-features-overview-platform-toggle-request.dto.ts` | dto | Request/response contract for features-overview (platform toggle request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-exceptions/superadmin-features-overview-exceptions.ts` | exception | Typed exception classes and error codes for features-overview. |
| `overview-mappers/superadmin-features-overview-rag.mapper.ts` | mapper | Pure mapping for features-overview (rag); no I/O, no framework state (Rule 89). |
| `overview-mappers/superadmin-features-overview-response.mapper.ts` | mapper | Pure mapping for features-overview (response); no I/O, no framework state (Rule 89). |
| `overview-migrations/1796477200002-SuperadminFeaturesOverview-CreateConditionalDefaults.ts` | migration | Conditional owner-local DDL, not registered or approved for activation. |
| `overview-migrations/1796477300001-SuperadminFeaturesOverview-CreateConditionalEntitlements.ts` | migration | Conditional MASTER_DB schema; must not activate until entitlement authority is frozen. |
| `overview-repositories/superadmin-features-overview-plan-feature-entitlement.entity.ts` | entity | Conditional plan-specific feature entitlement, owned by features-overview. |
| `overview-repositories/superadmin-features-overview-platform-feature-default.entity.ts` | entity | Conditional MASTER_DB feature governance schema; not a live authorization grant. |
| `overview-repositories/superadmin-features-overview-search.repository.ts` | repository | Persistence layer for features-overview (search): parameterized data access on superadmin_features_overview_records; ORM rows never leave this layer (Rule 89). |
| `overview-repositories/superadmin-features-overview-snapshot-read.repository.ts` | repository | Conditional feature snapshot read; no writes, registration or public authorization. |
| `overview-services/superadmin-features-overview-api-guard-simulation.service.ts` | service | Application service for features-overview (api guard simulation): orchestrates SuperadminFeaturesOverviewAuthorizationService, SuperadminFeaturesOverviewSearchRepository; owns no SQL (Rule 7). |
| `overview-services/superadmin-features-overview-authorization.service.ts` | service | Application service for features-overview (authorization): orchestrates domain rules; owns no SQL (Rule 7). |
| `overview-services/superadmin-features-overview-candidate-provider.service.ts` | service | Owner-local, authorized, freshness-checked candidate feature snapshot adapter; no live grant. |
| `overview-services/superadmin-features-overview-plan-entitlement-update.service.ts` | service | Application service for features-overview (plan entitlement update): orchestrates SuperadminFeaturesOverviewAuthorizationService, SuperadminFeaturesOverviewSearchRepository, SuperadminFeaturesOverviewResponseMapper, FeaturesOverviewAuditPort, FeaturesOverviewOutboxPort; owns no SQL (Rule 7). |
| `overview-services/superadmin-features-overview-platform-module-state-query.service.ts` | service | Application service for features-overview (platform module state query): orchestrates SuperadminFeaturesOverviewAuthorizationService, SuperadminFeaturesOverviewSearchRepository, SuperadminFeaturesOverviewResponseMapper, SuperadminFeaturesOverviewRagMapper; owns no SQL (Rule 7). |
| `overview-services/superadmin-features-overview-platform-toggle.service.ts` | service | Application service for features-overview (platform toggle): orchestrates SuperadminFeaturesOverviewAuthorizationService, SuperadminFeaturesOverviewSearchRepository, SuperadminFeaturesOverviewResponseMapper, FeaturesOverviewAuditPort, FeaturesOverviewOutboxPort; owns no SQL (Rule 7). |
| `overview-types/superadmin-features-overview-types.ts` | types | Type definitions for features-overview. |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **5** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminFeaturesOverviewCommandController.toggle` | POST | `/api/v1/superadmin/features/overview/toggle` | POST features-overview (toggle) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminFeaturesOverviewCommandController.updateEntitlements` | PUT | `/api/v1/superadmin/features/overview/plan-entitlements` | PUT features-overview (plan-entitlements) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminFeaturesOverviewCommandController.simulateGuard` | POST | `/api/v1/superadmin/features/overview/simulate-guard` | POST features-overview (simulate-guard) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminFeaturesOverviewQueryController.list` | GET | `/api/v1/superadmin/features/overview` | GET features-overview (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/superadmin/features/overview/toggle` | body: SuperadminFeaturesOverviewPlatformToggleSchema(moduleId, level, enabled); SuperadminFeaturesOverviewPlatformToggleRequestDto(); SuperadminFeaturesOverviewCommandResponseDto() | — |
| `PUT /api/v1/superadmin/features/overview/plan-entitlements` | body: SuperadminFeaturesOverviewPlanEntitlementUpdateSchema(moduleId, starterPlanAllowed, professionalPlanAllowed, enterprisePlanAllowed); SuperadminFeaturesOverviewPlanEntitlementUpdateRequestDto(); SuperadminFeaturesOverviewCommandResponseDto() | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `POST /api/v1/superadmin/features/overview/simulate-guard` | body: SuperadminFeaturesOverviewApiGuardSimulationSchema(moduleId, endpoint, method, planTier, tenantOverride); SuperadminFeaturesOverviewApiGuardSimulationRequestDto(method, tenantOverride) | — |
| `GET /api/v1/superadmin/features/overview` | query: SuperadminFeaturesOverviewFilterSchema(search, category, format); SuperadminFeaturesOverviewFilterDto(search, category, format) | — |

### Response Shapes
| Response DTO | File | Fields |
|---|---|---|
| `SuperadminFeaturesOverviewCommandResponseDto` | `superadmin-features-overview-command-response.dto.ts` | — |
| `SuperadminFeaturesOverviewPlatformModuleStateResponseDto` | `superadmin-features-overview-platform-module-state-response.dto.ts` | — |

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): `SuperadminFeaturesOverviewCommandResponseDto` → — | `SuperadminFeaturesOverviewPlatformModuleStateResponseDto` → —.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/features/overview` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/superadmin/features/overview/toggle**
1. SuperadminFeaturesOverviewCommandController.toggle runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminFeaturesOverviewPlatformToggleService.execute().
3. SuperadminFeaturesOverviewAuthorizationService checks the permission `superadmin.features.overview.platform_toggle`.
4. SuperadminFeaturesOverviewSearchRepository reads/writes `superadmin_features_overview_records`.
5. SuperadminFeaturesOverviewResponseMapper maps the result.
6. FeaturesOverviewAuditPort records an audit entry.
7. FeaturesOverviewOutboxPort publishes `FEATURES.PLATFORM_DEFAULT.TOGGLED`.

**PUT /api/v1/superadmin/features/overview/plan-entitlements**
1. SuperadminFeaturesOverviewCommandController.updateEntitlements runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminFeaturesOverviewPlanEntitlementUpdateService.execute().
3. SuperadminFeaturesOverviewAuthorizationService checks the permission `superadmin.features.overview.plan_entitlement.update`.
4. SuperadminFeaturesOverviewSearchRepository reads/writes `superadmin_features_overview_records`.
5. SuperadminFeaturesOverviewResponseMapper maps the result.
6. FeaturesOverviewAuditPort records an audit entry.
7. FeaturesOverviewOutboxPort publishes `FEATURES.PLAN_ENTITLEMENT.UPDATED`.

**POST /api/v1/superadmin/features/overview/simulate-guard**
1. SuperadminFeaturesOverviewCommandController.simulateGuard runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminFeaturesOverviewApiGuardSimulationService.simulate().
3. SuperadminFeaturesOverviewAuthorizationService checks the permission `superadmin.features.overview.api_simulate`.
4. SuperadminFeaturesOverviewSearchRepository reads/writes `superadmin_features_overview_records`.

**GET /api/v1/superadmin/features/overview**
1. SuperadminFeaturesOverviewQueryController.list runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminFeaturesOverviewPlatformModuleStateQueryService.execute().
3. SuperadminFeaturesOverviewAuthorizationService checks the permission `superadmin.features.overview.view`.
4. SuperadminFeaturesOverviewSearchRepository reads/writes `superadmin_features_overview_records`.
5. SuperadminFeaturesOverviewResponseMapper maps the result.
6. SuperadminFeaturesOverviewRagMapper maps the result.

## 7. Permissions, RBAC & Tenant Isolation Rules
| Permission key | Code |
|---|---|
| `VIEW` | `superadmin.features.overview.view` |
| `PLATFORM_TOGGLE` | `superadmin.features.overview.platform_toggle` |
| `PLAN_ENTITLEMENT_UPDATE` | `superadmin.features.overview.plan_entitlement.update` |
| `API_SIMULATE` | `superadmin.features.overview.api_simulate` |

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: `SuperadminFeaturesOverviewPlanFeatureEntitlementEntity` → `superadmin_plan_feature_entitlements`, `SuperadminFeaturesOverviewPlatformFeatureDefaultEntity` → `superadmin_platform_feature_defaults`.
- **Tables referenced by repository SQL**: `superadmin_features_overview_records`, `libraries`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `feature_definitions`, `superadmin_platform_feature_defaults`, `superadmin_plan_feature_entitlements`, `superadmin_tenant_feature_overrides`.
- **Migrations**: `1796477200002-SuperadminFeaturesOverview-CreateConditionalDefaults.ts`, `1796477300001-SuperadminFeaturesOverview-CreateConditionalEntitlements.ts`.
- **Soft-Delete Policy**: 2/4 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `superadmin-features-overview-read.repository.ts` | none | none | no | no |
| `SuperadminFeaturesOverviewSearchRepository` | `superadmin_features_overview_records` | `seed`, `save`, `saveAsync`, `findById`, `findByIdAsync`, `all`, `allAsync`, `list` (+1 more) | no | yes (test-only path; do not rely on it in production) |
| `SuperadminFeaturesOverviewSnapshotReadRepository` | `libraries`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `feature_definitions`, `superadmin_platform_feature_defaults`, `superadmin_plan_feature_entitlements` (+1 more) | `authorize`, `verifyEvidence`, `AND`, `AND`, `read` | no | no |
| `superadmin-features-overview-write.repository.ts` | none | none | no | no |

## 10. Caching Strategy & Redis Key Registry
- No Redis/cache usage exists in this sub-module (verified by source scan), so there is no key registry or TTL to maintain; Rule 106 is NOT_APPLICABLE until caching is introduced.

## 11. Event Emitter & Consumer Registry
| Constant | Event name | Emitting service(s) |
|---|---|---|
| `PLATFORM_DEFAULT_TOGGLED` | `FEATURES.PLATFORM_DEFAULT.TOGGLED` | `SuperadminFeaturesOverviewPlatformToggleService` |
| `PLAN_ENTITLEMENT_UPDATED` | `FEATURES.PLAN_ENTITLEMENT.UPDATED` | `SuperadminFeaturesOverviewPlanEntitlementUpdateService` |

- Consumed events: none declared in `contracts/required-core-contracts.json` or source (no @OnEvent/subscribe usage).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue, @Cron job or DLQ is defined in this sub-module (source scan); Rules 23/42/61 are NOT_APPLICABLE here.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic locks: none (no FOR UPDATE in repositories).
- Idempotency-handling services: none.
- Mutating routes: `POST /api/v1/superadmin/features/overview/toggle [no idem header read]`, `PUT /api/v1/superadmin/features/overview/plan-entitlements [idem]`, `POST /api/v1/superadmin/features/overview/simulate-guard [no idem header read]`.

## 14. Error & Exception Registry
| Exception | Error code |
|---|---|
| `SuperadminFeaturesOverviewForbiddenException` | `FEATURES.OVERVIEW.FORBIDDEN` |
| `SuperadminFeaturesOverviewForbiddenException` | `FEATURES.OVERVIEW.VALIDATION_FAILED` |
| NestJS HTTP exception | `FEATURES.OVERVIEW.ACTOR_MISSING` |

## 15. Security, PII & Audit Logging Requirements
- Audit logging: mutating services depend on an audit port (`SuperadminFeaturesOverviewPlanEntitlementUpdateService`, `SuperadminFeaturesOverviewPlatformToggleService`).
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `typeorm`, `zod`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator`, `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard`, `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor`, `@/core/entities/base-master.entity`.
- **Declared host contracts**: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 0I — Source-file count within Gate 3 bounds (3..25 non-spec .ts): NON_COMPLIANT — 39 non-spec .ts files (target 5-20; >25 is a mega-module).
  - Rule 24 — No inline CREATE TABLE IF NOT EXISTS in repositories: NON_COMPLIANT — 1 repositories contain inline DDL.
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/features/overview/toggle; POST /api/v1/superadmin/features/overview/simulate-guard (PUT replace may be naturally idempotent — owner decision).
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 2 files lack the two-line header.
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 11/11 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 7 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (4 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-features/features-overview/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: features-tenant-overrides) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | NON_COMPLIANT | 39 non-spec .ts files (target 5-20; >25 is a mega-module). |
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
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/features/overview/toggle; POST /api/v1/superadmin/features/overview/simulate-guard (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/1. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 2 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 11/11 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | COMPLIANT | 0/11 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 7 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-features-overview-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `features-overview.harness.ts`, `features-overview.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | features-overview-backend-feature.md, features-overview-backend-forbidden.md, features-overview-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | COMPLIANT | Tables: `superadmin_plan_feature_entitlements`, `superadmin_platform_feature_defaults`. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named `execute`; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (4 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `features-overview.harness.ts`, `features-overview.seed.ts` in `overview-tests/harness/`.
2. **Fixtures**: `superadmin-features-overview-mock-scenarios.ts` in `overview-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 7 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `features-overview/` into `src/backend-superadmin/superadmin-modules/superadmin-features/`.
2. Import `FeaturesOverviewModule` in `superadmin-features.module.ts` (already wired in this repository).
3. Run migrations: `1796477200002-SuperadminFeaturesOverview-CreateConditionalDefaults.ts`, `1796477300001-SuperadminFeaturesOverview-CreateConditionalEntitlements.ts`.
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
