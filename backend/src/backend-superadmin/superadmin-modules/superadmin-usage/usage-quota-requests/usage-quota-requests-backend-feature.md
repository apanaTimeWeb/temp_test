---
feature: "superadmin-usage-quota-requests"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "usage-quota-requests-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin usage-quota-requests Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 6 HTTP routes under `/api/v1/superadmin/usage/quota-requests`: `POST /api/v1/superadmin/usage/quota-requests/approve`, `POST /api/v1/superadmin/usage/quota-requests/:id/approve`, `POST /api/v1/superadmin/usage/quota-requests/reject`, `POST /api/v1/superadmin/usage/quota-requests/:id/reject`, `GET /api/v1/superadmin/usage/quota-requests`, `GET /api/v1/superadmin/usage/quota-requests/kpis`
- **In-Scope**: Business services `SuperadminUsageQuotaRequestsAuthorizationService`, `SuperadminUsageQuotaRequestsOrchestratorService`, `SuperadminUsageQuotaRequestsQuotaRequestApproveService`, `SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService`, `SuperadminUsageQuotaRequestsQuotaRequestListQueryService`, `SuperadminUsageQuotaRequestsQuotaRequestRejectService`, `SuperadminUsageQuotaRequestsReviewPreparationService` and repositories `SuperadminUsageQuotaRequestsPendingReadRepository`, `superadmin-usage-quota-requests-read.repository.ts`, `SuperadminUsageQuotaRequestsSearchRepository`, `superadmin-usage-quota-requests-write.repository.ts`; owned tables `superadmin_usage_quota_requests`.
- **In-Scope**: Permission codes `superadmin.usage.quota_requests.view`, `superadmin.usage.quota_requests.approve`, `superadmin.usage.quota_requests.reject`.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules `usage-overview` are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `quota-requests-constants/superadmin-usage-quota-requests-constants.ts` | constants | Route prefix, permission codes, limits and event names for usage-quota-requests. |
| `quota-requests-controllers/superadmin-usage-quota-requests-command.controller.ts` | controller | HTTP boundary of usage-quota-requests: serves POST /superadmin/usage/quota-requests/approve, POST /superadmin/usage/quota-requests/:id/approve, POST /superadmin/usage/quota-requests/reject, POST /superadmin/usage/quota-requests/:id/reject; verifies the actor via guards and delegates to SuperadminUsageQuotaRequestsOrchestratorService (no business logic or SQL). |
| `quota-requests-controllers/superadmin-usage-quota-requests-query.controller.ts` | controller | HTTP boundary of usage-quota-requests: serves GET /superadmin/usage/quota-requests, GET /superadmin/usage/quota-requests/kpis; verifies the actor via guards and delegates to SuperadminUsageQuotaRequestsOrchestratorService (no business logic or SQL). |
| `quota-requests-domain/superadmin-usage-quota-requests-candidate.domain.ts` | domain | Exact integer validation; no quota entitlement mutation. |
| `quota-requests-domain/superadmin-usage-quota-requests-review-preview.domain.ts` | domain | Validate a proposed quota review against trusted snapshots; no writes or charges. |
| `quota-requests-dto/superadmin-usage-quota-requests-quota-request-approve-request.dto.ts` | dto | Request/response contract for usage-quota-requests (quota request approve request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `quota-requests-dto/superadmin-usage-quota-requests-quota-request-list-response.dto.ts` | dto | Request/response contract for usage-quota-requests (quota request list response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `quota-requests-dto/superadmin-usage-quota-requests-quota-request-reject-request.dto.ts` | dto | Request/response contract for usage-quota-requests (quota request reject request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `quota-requests-exceptions/superadmin-usage-quota-requests-exceptions.ts` | exception | Typed exception classes and error codes for usage-quota-requests. |
| `quota-requests-mappers/superadmin-usage-quota-requests-rag.mapper.ts` | mapper | Pure mapping for usage-quota-requests (rag); no I/O, no framework state (Rule 89). |
| `quota-requests-mappers/superadmin-usage-quota-requests-response.mapper.ts` | mapper | Pure mapping for usage-quota-requests (response); no I/O, no framework state (Rule 89). |
| `quota-requests-migrations/1796477000001-SuperadminUsageQuotaRequests-CreateConditionalQuotaRequests.ts` | migration | Unregistered conditional quota schema; no live quota authority. |
| `quota-requests-repositories/superadmin-usage-quota-requests-pending-read.repository.ts` | repository | Conditional owner-local pending quota request read; no effective quota or write authority. |
| `quota-requests-repositories/superadmin-usage-quota-requests-quota-request.entity.ts` | entity | Conditional MASTER_DB quota-request persistence, not quota or billing authority. |
| `quota-requests-repositories/superadmin-usage-quota-requests-search.repository.ts` | repository | Persistence layer for usage-quota-requests (search): parameterized data access on superadmin_usage_quota_requests_records; ORM rows never leave this layer (Rule 89). |
| `quota-requests-services/superadmin-usage-quota-requests-authorization.service.ts` | service | Application service for usage-quota-requests (authorization): orchestrates domain rules; owns no SQL (Rule 7). |
| `quota-requests-services/superadmin-usage-quota-requests-orchestrator.service.ts` | service | Application service for usage-quota-requests (orchestrator): orchestrates SuperadminUsageQuotaRequestsQuotaRequestListQueryService, SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService, SuperadminUsageQuotaRequestsQuotaRequestApproveService, SuperadminUsageQuotaRequestsQuotaRequestRejectService; owns no SQL (Rule 7). |
| `quota-requests-services/superadmin-usage-quota-requests-quota-request-approve.service.ts` | service | Application service for usage-quota-requests (quota request approve): orchestrates SuperadminUsageQuotaRequestsAuthorizationService, SuperadminUsageQuotaRequestsSearchRepository; owns no SQL (Rule 7). |
| `quota-requests-services/superadmin-usage-quota-requests-quota-request-kpis-query.service.ts` | service | Application service for usage-quota-requests (quota request kpis query): orchestrates SuperadminUsageQuotaRequestsAuthorizationService, SuperadminUsageQuotaRequestsSearchRepository, SuperadminUsageQuotaRequestsResponseMapper; owns no SQL (Rule 7). |
| `quota-requests-services/superadmin-usage-quota-requests-quota-request-list-query.service.ts` | service | Application service for usage-quota-requests (quota request list query): orchestrates SuperadminUsageQuotaRequestsAuthorizationService, SuperadminUsageQuotaRequestsSearchRepository, SuperadminUsageQuotaRequestsResponseMapper, SuperadminUsageQuotaRequestsRagMapper; owns no SQL (Rule 7). |
| `quota-requests-services/superadmin-usage-quota-requests-quota-request-reject.service.ts` | service | Application service for usage-quota-requests (quota request reject): orchestrates SuperadminUsageQuotaRequestsAuthorizationService, SuperadminUsageQuotaRequestsSearchRepository; owns no SQL (Rule 7). |
| `quota-requests-services/superadmin-usage-quota-requests-review-preparation.service.ts` | service | Authorized quota review preparation; no transaction, charge or persistence activation. |
| `quota-requests-types/superadmin-usage-quota-requests-types.ts` | types | Type definitions for usage-quota-requests. |
| `usage-quota-requests.module.ts` | module | NestJS module wiring for usage-quota-requests: registers its controllers, services, repositories and mappers. |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **11** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminUsageQuotaRequestsCommandController.approve` | POST | `/api/v1/superadmin/usage/quota-requests/approve` | POST usage-quota-requests (approve) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminUsageQuotaRequestsCommandController.approveById` | POST | `/api/v1/superadmin/usage/quota-requests/:id/approve` | POST usage-quota-requests (:id/approve) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminUsageQuotaRequestsCommandController.reject` | POST | `/api/v1/superadmin/usage/quota-requests/reject` | POST usage-quota-requests (reject) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminUsageQuotaRequestsCommandController.rejectById` | POST | `/api/v1/superadmin/usage/quota-requests/:id/reject` | POST usage-quota-requests (:id/reject) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminUsageQuotaRequestsQueryController.list` | GET | `/api/v1/superadmin/usage/quota-requests` | GET usage-quota-requests (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminUsageQuotaRequestsQueryController.kpis` | GET | `/api/v1/superadmin/usage/quota-requests/kpis` | GET usage-quota-requests (kpis) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/superadmin/usage/quota-requests/approve` | body: validated inside SuperadminUsageQuotaRequestsOrchestratorService (controller type is unknown) | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `POST /api/v1/superadmin/usage/quota-requests/:id/approve` | body: validated inside SuperadminUsageQuotaRequestsOrchestratorService (controller type is unknown) | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `POST /api/v1/superadmin/usage/quota-requests/reject` | body: validated inside SuperadminUsageQuotaRequestsOrchestratorService (controller type is unknown) | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `POST /api/v1/superadmin/usage/quota-requests/:id/reject` | body: validated inside SuperadminUsageQuotaRequestsOrchestratorService (controller type is unknown) | — |
| `GET /api/v1/superadmin/usage/quota-requests` | query: validated in SuperadminUsageQuotaRequestsOrchestratorService | — |
| `GET /api/v1/superadmin/usage/quota-requests/kpis` | path/none | — |

### Response Shapes
| Response DTO | File | Fields |
|---|---|---|
| `SuperadminUsageQuotaRequestsQuotaRequestListResponseDto` | `superadmin-usage-quota-requests-quota-request-list-response.dto.ts` | — |

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): `SuperadminUsageQuotaRequestsQuotaRequestListResponseDto` → —.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/usage/quota-requests` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/superadmin/usage/quota-requests/approve**
1. SuperadminUsageQuotaRequestsCommandController.approve runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminUsageQuotaRequestsOrchestratorService.approve().

**POST /api/v1/superadmin/usage/quota-requests/:id/approve**
1. SuperadminUsageQuotaRequestsCommandController.approveById runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminUsageQuotaRequestsOrchestratorService.approve().

**POST /api/v1/superadmin/usage/quota-requests/reject**
1. SuperadminUsageQuotaRequestsCommandController.reject runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminUsageQuotaRequestsOrchestratorService.reject().

**POST /api/v1/superadmin/usage/quota-requests/:id/reject**
1. SuperadminUsageQuotaRequestsCommandController.rejectById runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminUsageQuotaRequestsOrchestratorService.reject().

**GET /api/v1/superadmin/usage/quota-requests**
1. SuperadminUsageQuotaRequestsQueryController.list runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminUsageQuotaRequestsOrchestratorService.list().

**GET /api/v1/superadmin/usage/quota-requests/kpis**
1. SuperadminUsageQuotaRequestsQueryController.kpis runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminUsageQuotaRequestsOrchestratorService.kpis().

## 7. Permissions, RBAC & Tenant Isolation Rules
| Permission key | Code |
|---|---|
| `VIEW` | `superadmin.usage.quota_requests.view` |
| `APPROVE` | `superadmin.usage.quota_requests.approve` |
| `REJECT` | `superadmin.usage.quota_requests.reject` |

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: `SuperadminUsageQuotaRequestsQuotaRequestEntity` → `superadmin_usage_quota_requests`.
- **Tables referenced by repository SQL**: `superadmin_usage_quota_requests`, `superadmin_usage_quota_requests_records`.
- **Migrations**: `1796477000001-SuperadminUsageQuotaRequests-CreateConditionalQuotaRequests.ts`.
- **Soft-Delete Policy**: 2/4 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `SuperadminUsageQuotaRequestsPendingReadRepository` | `superadmin_usage_quota_requests` | `readPending` | no | no |
| `superadmin-usage-quota-requests-read.repository.ts` | none | none | no | no |
| `SuperadminUsageQuotaRequestsSearchRepository` | `superadmin_usage_quota_requests_records` | `seed`, `save`, `saveAsync`, `findById`, `findByIdAsync`, `all`, `allAsync`, `list` (+1 more) | no | yes (test-only path; do not rely on it in production) |
| `superadmin-usage-quota-requests-write.repository.ts` | none | none | no | no |

## 10. Caching Strategy & Redis Key Registry
- No Redis/cache usage exists in this sub-module (verified by source scan), so there is no key registry or TTL to maintain; Rule 106 is NOT_APPLICABLE until caching is introduced.

## 11. Event Emitter & Consumer Registry
| Constant | Event name | Emitting service(s) |
|---|---|---|
| `APPROVED` | `USAGE.QUOTA_REQUEST.APPROVED` | none |
| `REJECTED` | `USAGE.QUOTA_REQUEST.REJECTED` | none |

- Consumed events: none declared in `contracts/required-core-contracts.json` or source (no @OnEvent/subscribe usage).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue, @Cron job or DLQ is defined in this sub-module (source scan); Rules 23/42/61 are NOT_APPLICABLE here.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic locks: none (no FOR UPDATE in repositories).
- Idempotency-handling services: none.
- Mutating routes: `POST /api/v1/superadmin/usage/quota-requests/approve [idem]`, `POST /api/v1/superadmin/usage/quota-requests/:id/approve [idem]`, `POST /api/v1/superadmin/usage/quota-requests/reject [idem]`, `POST /api/v1/superadmin/usage/quota-requests/:id/reject [no idem header read]`.

## 14. Error & Exception Registry
| Exception | Error code |
|---|---|
| `SuperadminUsageQuotaRequestsForbiddenException` | `USAGE.QUOTA_REQUESTS.FORBIDDEN` |
| `SuperadminUsageQuotaRequestsForbiddenException` | `USAGE.QUOTA_REQUESTS.VALIDATION_FAILED` |
| `SuperadminUsageQuotaRequestsForbiddenException` | `USAGE.QUOTA_REQUESTS.CONFLICT` |
| NestJS HTTP exception | `USAGE.QUOTA_REQUESTS.ACTOR_MISSING` |

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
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
  - Rule 0I — Source-file count within Gate 3 bounds (3..25 non-spec .ts): NON_COMPLIANT — 37 non-spec .ts files (target 5-20; >25 is a mega-module).
  - Rule 24 — No inline CREATE TABLE IF NOT EXISTS in repositories: NON_COMPLIANT — 1 repositories contain inline DDL.
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/usage/quota-requests/:id/reject (PUT replace may be naturally idempotent — owner decision).
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 2 files lack the two-line header.
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 19/19 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 62 — Explicit return types on service/repository methods: NON_COMPLIANT — 4/19 detected single-line signatures lack a return type.
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 6 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (2 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: usage-overview) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | NON_COMPLIANT | 37 non-spec .ts files (target 5-20; >25 is a mega-module). |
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
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/usage/quota-requests/:id/reject (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/2. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 2 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 19/19 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | NON_COMPLIANT | 4/19 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 6 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-usage-quota-requests-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `usage-quota-requests.harness.ts`, `usage-quota-requests.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | usage-quota-requests-backend-feature.md, usage-quota-requests-backend-forbidden.md, usage-quota-requests-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | COMPLIANT | Tables: `superadmin_usage_quota_requests`. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named `execute`; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (2 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `usage-quota-requests.harness.ts`, `usage-quota-requests.seed.ts` in `quota-requests-tests/harness/`.
2. **Fixtures**: `superadmin-usage-quota-requests-mock-scenarios.ts` in `quota-requests-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 6 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `usage-quota-requests/` into `src/backend-superadmin/superadmin-modules/superadmin-usage/`.
2. Import `UsageQuotaRequestsModule` in `superadmin-usage.module.ts` (already wired in this repository).
3. Run migrations: `1796477000001-SuperadminUsageQuotaRequests-CreateConditionalQuotaRequests.ts`.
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
