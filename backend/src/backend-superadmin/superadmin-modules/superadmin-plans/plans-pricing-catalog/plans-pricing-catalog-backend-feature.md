---
feature: "superadmin-plans-pricing-catalog"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "plans-pricing-catalog-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin plans-pricing-catalog Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/superadmin/plans/catalog`: `POST /api/v1/superadmin/plans/catalog`, `PUT /api/v1/superadmin/plans/catalog/:id`, `GET /api/v1/superadmin/plans/catalog`, `GET /api/v1/superadmin/plans/catalog/:id`
- **In-Scope**: Business services `SuperadminPlansPricingCatalogActivationService`, `SuperadminPlansPricingCatalogAuthorizationService`, `SuperadminPlansPricingCatalogPlanCreateService`, `SuperadminPlansPricingCatalogPlanListQueryService`, `SuperadminPlansPricingCatalogPlanUpdateService`, `superadmin-plans-pricing-catalog-pricing-catalog-query.service.ts`, `SuperadminPlansPricingCatalogQueryActivationService`, `SuperadminPlansPricingCatalogReadService`, `SuperadminPlansPricingCatalogWriteService` and repositories `SuperadminPlansPricingCatalogReadRepository`, `SuperadminPlansPricingCatalogSearchRepository`, `SuperadminPlansPricingCatalogWriteRepository`; owned tables `superadmin_saas_plans`.
- **In-Scope**: Permission codes none.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules `plans-promotions` are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `contracts/core-contracts.stub.ts` | stub | Ambient host contract types for standalone plans-pricing-catalog compilation/testing. |
| `plans-pricing-catalog.module.ts` | module | Explicit owner-local Nest registration; no default or implicit runtime activation. |
| `pricing-catalog-constants/superadmin-plans-pricing-catalog-constants.ts` | constants | Owner-local constants, allowlists, and bounds for plans-pricing-catalog. |
| `pricing-catalog-constants/superadmin-plans-pricing-catalog-events.constants.ts` | constants | Local domain event names for plans-pricing-catalog (Rule 50). |
| `pricing-catalog-controllers/superadmin-plans-pricing-catalog-command.controller.ts` | controller | Nest CQRS mutation routes; preserves durable status, headers and response body. |
| `pricing-catalog-controllers/superadmin-plans-pricing-catalog-http.boundary.ts` | file | Candidate HTTP boundary for owner-local Plans queries and mutations. |
| `pricing-catalog-controllers/superadmin-plans-pricing-catalog-query.controller.ts` | controller | Nest CQRS query routes; delegates all logic to the owner boundary. |
| `pricing-catalog-domain/superadmin-plans-pricing-catalog-pricing-plan.domain.ts` | domain | Pure business domain model for SaaS pricing plans (Rule 89). |
| `pricing-catalog-domain/superadmin-plans-pricing-catalog-read-model.domain.ts` | domain | Pure read-model projection helpers for plans-pricing-catalog (Rule 82A & Rule 89). |
| `pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.ts` | domain | Validate authoritative plan persistence without rounding money or inventing defaults. |
| `pricing-catalog-domain/superadmin-plans-pricing-catalog-transport.domain.ts` | domain | Exact owner-local metadata wire mapping; no derived usage or billing fields. |
| `pricing-catalog-dto/superadmin-plans-pricing-catalog-command-response.dto.ts` | dto | Command response DTO for pricing plan create/update mutations (Rule 28 & Rule 116). |
| `pricing-catalog-dto/superadmin-plans-pricing-catalog-filter.dto.ts` | dto | Query filter DTO for paginated pricing catalog reads (Rule 17, Rule 92, Rule 94). |
| `pricing-catalog-dto/superadmin-plans-pricing-catalog-list-response.dto.ts` | dto | Response DTOs for pricing catalog list and detail reads (Rule 28, Rule 82A, Rule 94). |
| `pricing-catalog-dto/superadmin-plans-pricing-catalog-plan-create-request.dto.ts` | dto | Request DTO and Zod schema for creating a SaaS pricing catalog plan (Rule 3 & Rule 116). |
| `pricing-catalog-dto/superadmin-plans-pricing-catalog-plan-update-request.dto.ts` | dto | Request DTO and Zod schema for updating/replacing a SaaS pricing catalog plan (Rule 3 & Rule 116). |
| `pricing-catalog-exceptions/superadmin-plans-pricing-catalog-exceptions.ts` | exception | Typed domain exceptions for plans-pricing-catalog (Rule 6 & Rule 64). |
| `pricing-catalog-mappers/superadmin-plans-pricing-catalog-pricing-plan.mapper.ts` | mapper | Maps PlanSnapshot persistence records to pure PricingPlanDomainRecord objects (Rule 89). |
| `pricing-catalog-mappers/superadmin-plans-pricing-catalog-rag.mapper.ts` | mapper | Render authoritative plan metadata as Rule 117 Markdown without invented defaults. |
| `pricing-catalog-mappers/superadmin-plans-pricing-catalog-response.mapper.ts` | mapper | Maps PricingPlanDomainRecord into canonical API response DTOs and envelopes (Rule 28 & Rule 89). |
| `pricing-catalog-migrations/1796476200001-SuperadminPlansPricingCatalog-CreatePlans.ts` | migration | Additive MASTER_DB migration; explicit stream and transaction only. |
| `pricing-catalog-migrations/1796479600006-SuperadminPlansPricingCatalog-AddCatalogIndexes.ts` | migration | ADDITIVE / guarded reversible MASTER_DB migration indexing superadmin SaaS plans by tier and popularity. |
| `pricing-catalog-repositories/superadmin-plans-pricing-catalog-pricing-plan.entity.ts` | entity | Authoritative superadmin_saas_plans MASTER_DB persistence; no public API. |
| `pricing-catalog-repositories/superadmin-plans-pricing-catalog-read.repository.ts` | repository | Owner-local reads of registered MASTER_DB pricing plan rows, never tenant or sibling DDL. |
| `pricing-catalog-repositories/superadmin-plans-pricing-catalog-search.repository.ts` | repository | Owner-local parameterized search and filter queries on MASTER_DB superadmin_saas_plans (Rule 7, Rule 17, Rule 92). |
| `pricing-catalog-repositories/superadmin-plans-pricing-catalog-write.repository.ts` | repository | Conditional owner-local persistence primitives for the registered MASTER_DB table. |
| `pricing-catalog-services/superadmin-plans-pricing-catalog-activation.service.ts` | service | Owner-local approved metadata command integration; no Nest route registered. |
| `pricing-catalog-services/superadmin-plans-pricing-catalog-authorization.service.ts` | service | Actor authorization guard helpers for plans-pricing-catalog (Rule 83). |
| `pricing-catalog-services/superadmin-plans-pricing-catalog-plan-create.service.ts` | service | Use-case command service for creating pricing catalog plans (Rule 1, Rule 48, Rule 103). |
| `pricing-catalog-services/superadmin-plans-pricing-catalog-plan-list-query.service.ts` | service | Use-case service for paginated & RAG-ready pricing catalog queries (Rule 1, Rule 48, Rule 117). |
| `pricing-catalog-services/superadmin-plans-pricing-catalog-plan-update.service.ts` | service | Use-case command service for replacing/updating pricing catalog plans (Rule 1, Rule 41, Rule 103). |
| `pricing-catalog-services/superadmin-plans-pricing-catalog-query-activation.service.ts` | service | Bind existing read service to verified platform permission evidence. |
| `pricing-catalog-services/superadmin-plans-pricing-catalog-read.service.ts` | service | Internal plan catalog reads, not a public HTTP authorization contract. |
| `pricing-catalog-services/superadmin-plans-pricing-catalog-runtime.factory.ts` | file | Construct the owner-local runtime candidate from real initialized host infrastructure. |
| `pricing-catalog-services/superadmin-plans-pricing-catalog-write.service.ts` | service | Conditional owner-local command orchestration; never registered as a public API. |
| `pricing-catalog-types/superadmin-plans-pricing-catalog-types.ts` | types | Pure TypeScript contracts for plans-pricing-catalog (Rule 4). |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **3** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminPlansPricingCatalogCommandController.?` | POST | `/api/v1/superadmin/plans/catalog` | POST plans-pricing-catalog (root) | CorePlatformJwtGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminPlansPricingCatalogCommandController.?` | PUT | `/api/v1/superadmin/plans/catalog/:id` | PUT plans-pricing-catalog (:id) | CorePlatformJwtGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminPlansPricingCatalogQueryController.?` | GET | `/api/v1/superadmin/plans/catalog` | GET plans-pricing-catalog (root) | CorePlatformJwtGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminPlansPricingCatalogQueryController.?` | GET | `/api/v1/superadmin/plans/catalog/:id` | GET plans-pricing-catalog (:id) | CorePlatformJwtGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/superadmin/plans/catalog` | body: validated inside service (controller type is unknown) | — |
| `PUT /api/v1/superadmin/plans/catalog/:id` | body: validated inside service (controller type is unknown) | — |
| `GET /api/v1/superadmin/plans/catalog` | query: validated in service | — |
| `GET /api/v1/superadmin/plans/catalog/:id` | query: validated in service | — |

### Response Shapes
| Response DTO | File | Fields |
|---|---|---|
| `SuperadminPlansPricingCatalogCommandResponseDto` | `superadmin-plans-pricing-catalog-command-response.dto.ts` | — |
| `SuperadminPlansPricingCatalogPlanItemResponseDto` | `superadmin-plans-pricing-catalog-list-response.dto.ts` | — |
| `SuperadminPlansPricingCatalogListResponseDto` | `superadmin-plans-pricing-catalog-list-response.dto.ts` | — |

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): `SuperadminPlansPricingCatalogCommandResponseDto` → — | `SuperadminPlansPricingCatalogPlanItemResponseDto` → — | `SuperadminPlansPricingCatalogListResponseDto` → —.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/plans/catalog`, `GET /api/v1/superadmin/plans/catalog/:id` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/superadmin/plans/catalog**
1. SuperadminPlansPricingCatalogCommandController.? runs guards (CorePlatformJwtGuard) and resolves the verified actor.
2. delegates to SuperadminPlansPricingCatalogHttpBoundary.create().

**PUT /api/v1/superadmin/plans/catalog/:id**
1. SuperadminPlansPricingCatalogCommandController.? runs guards (CorePlatformJwtGuard) and resolves the verified actor.
2. delegates to SuperadminPlansPricingCatalogHttpBoundary.replace().

**GET /api/v1/superadmin/plans/catalog**
1. SuperadminPlansPricingCatalogQueryController.? runs guards (CorePlatformJwtGuard) and resolves the verified actor.
2. delegates to SuperadminPlansPricingCatalogHttpBoundary.list().

**GET /api/v1/superadmin/plans/catalog/:id**
1. SuperadminPlansPricingCatalogQueryController.? runs guards (CorePlatformJwtGuard) and resolves the verified actor.
2. delegates to SuperadminPlansPricingCatalogHttpBoundary.detail().

## 7. Permissions, RBAC & Tenant Isolation Rules
No permission constants declared.

- Controller guards: `CorePlatformJwtGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: `SuperadminPlansPricingCatalogPricingPlanEntity` → `superadmin_saas_plans`.
- **Tables referenced by repository SQL**: `superadmin_saas_plans`, `inserted`, `changed`.
- **Migrations**: `1796476200001-SuperadminPlansPricingCatalog-CreatePlans.ts`, `1796479600006-SuperadminPlansPricingCatalog-AddCatalogIndexes.ts`.
- **Soft-Delete Policy**: 3/3 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `SuperadminPlansPricingCatalogReadRepository` | `superadmin_saas_plans` | none | no | no |
| `SuperadminPlansPricingCatalogSearchRepository` | `superadmin_saas_plans` | `query`, `searchPage` | no | no |
| `SuperadminPlansPricingCatalogWriteRepository` | `superadmin_saas_plans`, `inserted`, `changed` | `query`, `lockCurrent`, `insert`, `replace` | yes | no |

## 10. Caching Strategy & Redis Key Registry
- Redis/cache references detected in source; review the files importing redis/cache before changing key formats (Rule 106).

## 11. Event Emitter & Consumer Registry
| Constant | Event name | Emitting service(s) |
|---|---|---|
| `PLAN_CREATED` | `PLANS.PLAN.CREATED` | none |
| `PLAN_UPDATED` | `PLANS.PLAN.UPDATED` | none |
| `PLAN_ARCHIVED` | `PLANS.PLAN.ARCHIVED` | none |
| `PLAN_ACTIVATED` | `PLANS.PLAN.ACTIVATED` | none |

- Consumed events: none declared in `contracts/required-core-contracts.json` or source (no @OnEvent/subscribe usage).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue, @Cron job or DLQ is defined in this sub-module (source scan); Rules 23/42/61 are NOT_APPLICABLE here.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic locks: `SuperadminPlansPricingCatalogWriteRepository` use FOR UPDATE (Rule 41).
- Idempotency-handling services: `SuperadminPlansPricingCatalogActivationService`, `SuperadminPlansPricingCatalogPlanCreateService`, `SuperadminPlansPricingCatalogPlanUpdateService`, `SuperadminPlansPricingCatalogWriteService`.
- Mutating routes: `POST /api/v1/superadmin/plans/catalog [no idem header read]`, `PUT /api/v1/superadmin/plans/catalog/:id [no idem header read]`.

## 14. Error & Exception Registry
| Exception | Error code |
|---|---|
| NestJS HTTP exception | `VALIDATION.DTO.FAILED` |
| NestJS HTTP exception | `PLANS.RESOURCE.NOT_FOUND` |
| NestJS HTTP exception | `SYSTEM.RESPONSE.INVALID` |
| NestJS HTTP exception | `PLANS.PAGE.INVALID` |
| NestJS HTTP exception | `PLANS.REVISION.CONFLICT` |
| NestJS HTTP exception | `PLANS.REVISION.EXHAUSTED` |
| NestJS HTTP exception | `PLANS.DATABASE.CONFIG_INVALID` |
| NestJS HTTP exception | `PLANS.DATABASE.IDENTITY_MISMATCH` |
| NestJS HTTP exception | `PLANS.ROWS.INVALID` |
| NestJS HTTP exception | `PLANS.ID.INVALID` |
| NestJS HTTP exception | `PLANS.WRITE.TRANSACTION_REQUIRED` |
| NestJS HTTP exception | `PLANS.WRITE.INPUT_INVALID` |
| NestJS HTTP exception | `PLANS.COMMAND.TRANSACTION_REQUIRED` |
| NestJS HTTP exception | `PLANS.ACTIVATION.PERSISTED_STATE_MISMATCH` |
| NestJS HTTP exception | `PLANS.QUERY.CONFIG_INVALID` |
| NestJS HTTP exception | `PLANS.QUERY.FORBIDDEN` |
| NestJS HTTP exception | `PLANS.QUERY.TRANSACTION_REQUIRED` |
| NestJS HTTP exception | `PLANS.DATABASE.SOURCE_INVALID` |
| NestJS HTTP exception | `PLANS.READ.FORBIDDEN` |
| NestJS HTTP exception | `PLAN.RUNTIME.PERMISSION_CONFIG_MISMATCH` |
| NestJS HTTP exception | `PLANS.COMMAND.RESULT_INVALID` |
| NestJS HTTP exception | `PLANS.COMMAND.POLICY_DENIED` |
| NestJS HTTP exception | `PLANS.COMMAND.EFFECTS_REQUIRED` |

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `node:crypto`, `node:net`, `typeorm`, `zod`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/core/audit/domain/core-audit-projection.domain`, `@/core/audit/repositories/core-audit-append.repository`, `@/core/authorization/repositories/core-platform-permission-evidence.repository`, `@/core/authorization/services/core-platform-command-policy.service`, `@/core/entities/base-master.entity`, `@/core/event-infrastructure/repositories/core-resource-change-outbox.repository`, `@/core/http/filters/core-api-exception.filter`, `@/core/http/services/core-api-error.service`, `@/core/http/services/core-platform-request.service`, `@/core/idempotency/domain/core-idempotency-response.domain`, `@/core/idempotency/repositories/core-idempotency-transaction.repository`, `@/core/idempotency/services/core-idempotency-command.service`, `@/core/idempotency/services/core-idempotency-redis-lease.service`, `@/core/identity/guards/core-platform-jwt.guard`, `@/core/types/api-response.types`, `@/core/types/pagination.types`, `@/core/utils/pagination.utils`.
- **Declared host contracts**: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 0I — Source-file count within Gate 3 bounds (3..25 non-spec .ts): NON_COMPLIANT — 42 non-spec .ts files (target 5-20; >25 is a mega-module).
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/plans/catalog; PUT /api/v1/superadmin/plans/catalog/:id (PUT replace may be naturally idempotent — owner decision).
  - Rule 117 — RAG projection for query routes: PARTIALLY_COMPLIANT — rag mapper present: true; GET routes with rag/format handling: 0/2.
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 1 files lack the two-line header.
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 5/6 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 3 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (2 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: plans-promotions) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | NON_COMPLIANT | 42 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | COMPLIANT | 0 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 3/3 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | COMPLIANT | FOR UPDATE present in SuperadminPlansPricingCatalogWriteRepository |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/plans/catalog; PUT /api/v1/superadmin/plans/catalog/:id (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | PARTIALLY_COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 0/2. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 1 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 5/6 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | COMPLIANT | 0/6 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 3 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-plans-pricing-catalog-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `plans-pricing-catalog.harness.ts`, `plans-pricing-catalog.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | plans-pricing-catalog-backend-feature.md, plans-pricing-catalog-backend-forbidden.md, plans-pricing-catalog-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | COMPLIANT | Tables: `superadmin_saas_plans`. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named `execute`, `run`; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (2 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `plans-pricing-catalog.harness.ts`, `plans-pricing-catalog.seed.ts` in `pricing-catalog-tests/harness/`.
2. **Fixtures**: `superadmin-plans-pricing-catalog-mock-scenarios.ts` in `pricing-catalog-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 3 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `plans-pricing-catalog/` into `src/backend-superadmin/superadmin-modules/superadmin-plans/`.
2. Import `SuperadminPlansPricingCatalogModule` in `superadmin-plans.module.ts` (already wired in this repository).
3. Run migrations: `1796476200001-SuperadminPlansPricingCatalog-CreatePlans.ts`, `1796479600006-SuperadminPlansPricingCatalog-AddCatalogIndexes.ts`.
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
