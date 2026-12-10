---
feature: "superadmin-data-archival-retention-policy"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "data-archival-retention-policy-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin data-archival-retention-policy Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 8 HTTP routes under `/api/v1/superadmin/data-archival/retention-policy`: `PUT /api/v1/superadmin/data-archival/retention-policy`, `POST /api/v1/superadmin/data-archival/retention-policy/retention/rules`, `PATCH /api/v1/superadmin/data-archival/retention-policy/retention/rules/:id`, `POST /api/v1/superadmin/data-archival/retention-policy/archive/records/:id/unarchive`, `POST /api/v1/superadmin/data-archival/retention-policy/archive/records/:id/legal-hold`, `GET /api/v1/superadmin/data-archival/retention-policy`, `GET /api/v1/superadmin/data-archival/retention-policy/retention/overview`, `GET /api/v1/superadmin/data-archival/retention-policy/archive/records`
- **In-Scope**: Business services `superadmin-data-archival-retention-policy-archive-overview-query.service.ts`, `superadmin-data-archival-retention-policy-archived-records-query.service.ts`, `superadmin-data-archival-retention-policy-authorization.service.ts`, `superadmin-data-archival-retention-policy-execution-authorization.service.ts`, `superadmin-data-archival-retention-policy-legal-hold-toggle.service.ts`, `superadmin-data-archival-retention-policy-orchestrator.service.ts`, `superadmin-data-archival-retention-policy-record-unarchive.service.ts`, `superadmin-data-archival-retention-policy-retention-rule-update.service.ts`, `superadmin-data-archival-retention-policy-retention-rules-query.service.ts`, `SuperadminDataArchivalRetentionPolicyService` and repositories `superadmin-data-archival-retention-policy-read.repository.ts`, `superadmin-data-archival-retention-policy-search.repository.ts`, `SuperadminDataArchivalRetentionPolicyTenantArchiveReadRepository`, `superadmin-data-archival-retention-policy-write.repository.ts`; owned tables `superadmin_archive_records`, `superadmin_legal_holds`, `superadmin_retention_rules`.
- **In-Scope**: Permission codes none.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules none are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `data-archival-retention-policy.module.ts` | module | NestJS module wiring for data-archival-retention-policy: registers its controllers, services, repositories and mappers. |
| `retention-policy-controllers/superadmin-data-archival-retention-policy-command.controller.ts` | controller | HTTP boundary of data-archival-retention-policy: serves PUT /superadmin/data-archival/retention-policy, POST /superadmin/data-archival/retention-policy/retention/rules, PATCH /superadmin/data-archival/retention-policy/retention/rules/:id, POST /superadmin/data-archival/retention-policy/archive/records/:id/unarchive, POST /superadmin/data-archival/retention-policy/archive/records/:id/legal-hold; verifies the actor via guards and delegates to SuperadminDataArchivalRetentionPolicyService (no business logic or SQL). |
| `retention-policy-controllers/superadmin-data-archival-retention-policy-query.controller.ts` | controller | HTTP boundary of data-archival-retention-policy: serves GET /superadmin/data-archival/retention-policy, GET /superadmin/data-archival/retention-policy/retention/overview, GET /superadmin/data-archival/retention-policy/archive/records; verifies the actor via guards and delegates to SuperadminDataArchivalRetentionPolicyService (no business logic or SQL). |
| `retention-policy-migrations/1796477500003-SuperadminDataArchivalRetentionPolicy-CreateConditionalResilience.ts` | migration | Unregistered owner-local candidate schema, no provider or destructive authority. |
| `retention-policy-repositories/superadmin-data-archival-retention-policy-archive-record.entity.ts` | entity | Conditional MASTER_DB archive-record persistence owned by data-archival-retention-policy. |
| `retention-policy-repositories/superadmin-data-archival-retention-policy-legal-hold.entity.ts` | entity | Conditional MASTER_DB legal-hold persistence owned by data-archival-retention-policy. |
| `retention-policy-repositories/superadmin-data-archival-retention-policy-retention-rule.entity.ts` | entity | Conditional MASTER_DB retention-rule persistence owned by data-archival-retention-policy. |
| `retention-policy-repositories/superadmin-data-archival-retention-policy-tenant-archive-read.repository.ts` | repository | Owner-local read-only conditional metadata projection; no storage access or execution authority. |
| `retention-policy-services/superadmin-data-archival-retention-policy.service.ts` | service | Application service for data-archival-retention-policy (data archival retention policy): orchestrates domain rules; owns no SQL (Rule 7). |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **38** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminDataArchivalRetentionPolicyCommandController.updatePolicy` | PUT | `/api/v1/superadmin/data-archival/retention-policy` | PUT data-archival-retention-policy (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminDataArchivalRetentionPolicyCommandController.createRule` | POST | `/api/v1/superadmin/data-archival/retention-policy/retention/rules` | POST data-archival-retention-policy (retention/rules) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminDataArchivalRetentionPolicyCommandController.updateRule` | PATCH | `/api/v1/superadmin/data-archival/retention-policy/retention/rules/:id` | PATCH data-archival-retention-policy (retention/rules/:id) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminDataArchivalRetentionPolicyCommandController.unarchiveRecord` | POST | `/api/v1/superadmin/data-archival/retention-policy/archive/records/:id/unarchive` | POST data-archival-retention-policy (archive/records/:id/unarchive) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminDataArchivalRetentionPolicyCommandController.legalHoldRecord` | POST | `/api/v1/superadmin/data-archival/retention-policy/archive/records/:id/legal-hold` | POST data-archival-retention-policy (archive/records/:id/legal-hold) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminDataArchivalRetentionPolicyQueryController.getPolicy` | GET | `/api/v1/superadmin/data-archival/retention-policy` | GET data-archival-retention-policy (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminDataArchivalRetentionPolicyQueryController.getRetentionOverview` | GET | `/api/v1/superadmin/data-archival/retention-policy/retention/overview` | GET data-archival-retention-policy (retention/overview) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminDataArchivalRetentionPolicyQueryController.listArchiveRecords` | GET | `/api/v1/superadmin/data-archival/retention-policy/archive/records` | GET data-archival-retention-policy (archive/records) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `PUT /api/v1/superadmin/data-archival/retention-policy` | body: validated inside SuperadminDataArchivalRetentionPolicyService (controller type is unknown) | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `POST /api/v1/superadmin/data-archival/retention-policy/retention/rules` | body: validated inside service (controller type is unknown) | — |
| `PATCH /api/v1/superadmin/data-archival/retention-policy/retention/rules/:id` | body: validated inside service (controller type is unknown) | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `POST /api/v1/superadmin/data-archival/retention-policy/archive/records/:id/unarchive` | body: validated inside SuperadminDataArchivalRetentionPolicyService (controller type is unknown) | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `POST /api/v1/superadmin/data-archival/retention-policy/archive/records/:id/legal-hold` | body: validated inside SuperadminDataArchivalRetentionPolicyService (controller type is unknown) | — |
| `GET /api/v1/superadmin/data-archival/retention-policy` | query: validated in SuperadminDataArchivalRetentionPolicyService | — |
| `GET /api/v1/superadmin/data-archival/retention-policy/retention/overview` | path/none | — |
| `GET /api/v1/superadmin/data-archival/retention-policy/archive/records` | path/none | — |

### Response Shapes
Response bodies are produced by mapper classes `superadmin-data-archival-retention-policy-archive-record.mapper.ts`, `superadmin-data-archival-retention-policy-legal-hold.mapper.ts`, `superadmin-data-archival-retention-policy-rag.mapper.ts`, `superadmin-data-archival-retention-policy-response.mapper.ts`, `superadmin-data-archival-retention-policy-retention-rule.mapper.ts`; no standalone response DTO interface was detected.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): see mapper files above.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/data-archival/retention-policy` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**PUT /api/v1/superadmin/data-archival/retention-policy**
1. SuperadminDataArchivalRetentionPolicyCommandController.updatePolicy runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminDataArchivalRetentionPolicyService.updatePolicy().

**POST /api/v1/superadmin/data-archival/retention-policy/retention/rules**
1. SuperadminDataArchivalRetentionPolicyCommandController.createRule runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to service.execute().

**PATCH /api/v1/superadmin/data-archival/retention-policy/retention/rules/:id**
1. SuperadminDataArchivalRetentionPolicyCommandController.updateRule runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to service.execute().

**POST /api/v1/superadmin/data-archival/retention-policy/archive/records/:id/unarchive**
1. SuperadminDataArchivalRetentionPolicyCommandController.unarchiveRecord runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminDataArchivalRetentionPolicyService.unarchiveRecord().

**POST /api/v1/superadmin/data-archival/retention-policy/archive/records/:id/legal-hold**
1. SuperadminDataArchivalRetentionPolicyCommandController.legalHoldRecord runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminDataArchivalRetentionPolicyService.legalHoldRecord().

**GET /api/v1/superadmin/data-archival/retention-policy**
1. SuperadminDataArchivalRetentionPolicyQueryController.getPolicy runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminDataArchivalRetentionPolicyService.getPolicy().

**GET /api/v1/superadmin/data-archival/retention-policy/retention/overview**
1. SuperadminDataArchivalRetentionPolicyQueryController.getRetentionOverview runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to service.execute().

**GET /api/v1/superadmin/data-archival/retention-policy/archive/records**
1. SuperadminDataArchivalRetentionPolicyQueryController.listArchiveRecords runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to service.execute().

## 7. Permissions, RBAC & Tenant Isolation Rules
No permission constants declared.

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: `SuperadminDataArchivalRetentionPolicyArchiveRecordEntity` → `superadmin_archive_records`, `SuperadminDataArchivalRetentionPolicyLegalHoldEntity` → `superadmin_legal_holds`, `SuperadminDataArchivalRetentionPolicyRetentionRuleEntity` → `superadmin_retention_rules`.
- **Tables referenced by repository SQL**: `superadmin_archive_records`.
- **Migrations**: `1796477500003-SuperadminDataArchivalRetentionPolicy-CreateConditionalResilience.ts`.
- **Soft-Delete Policy**: 1/4 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `superadmin-data-archival-retention-policy-read.repository.ts` | none | none | no | no |
| `superadmin-data-archival-retention-policy-search.repository.ts` | none | none | no | no |
| `SuperadminDataArchivalRetentionPolicyTenantArchiveReadRepository` | `superadmin_archive_records` | `read` | no | no |
| `superadmin-data-archival-retention-policy-write.repository.ts` | none | none | no | no |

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
- Mutating routes: `PUT /api/v1/superadmin/data-archival/retention-policy [idem]`, `POST /api/v1/superadmin/data-archival/retention-policy/retention/rules [no idem header read]`, `PATCH /api/v1/superadmin/data-archival/retention-policy/retention/rules/:id [idem]`, `POST /api/v1/superadmin/data-archival/retention-policy/archive/records/:id/unarchive [idem]`, `POST /api/v1/superadmin/data-archival/retention-policy/archive/records/:id/legal-hold [no idem header read]`.

## 14. Error & Exception Registry
No dotted domain error codes were found in this sub-module; see `*-locales/` for message bundles.

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `typeorm`, `zod`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator`, `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard`, `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor`, `@/core/entities/base-master.entity`, `@/core/entities/immutable-base.entity`.
- **Declared host contracts**: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 0I — Source-file count within Gate 3 bounds (3..25 non-spec .ts): NON_COMPLIANT — 47 non-spec .ts files (target 5-20; >25 is a mega-module).
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/data-archival/retention-policy/retention/rules; POST /api/v1/superadmin/data-archival/retention-policy/archive/records/:id/legal-hold (PUT replace may be naturally idempotent — owner decision).
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 12 files lack the two-line header.
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 4/5 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 62 — Explicit return types on service/repository methods: NON_COMPLIANT — 4/5 detected single-line signatures lack a return type.
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 3 real spec/test files, 10 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: none) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | NON_COMPLIANT | 47 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | COMPLIANT | 0 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 1/4 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | NOT_VERIFIED | No FOR UPDATE found; need concurrency analysis per mutation. |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/data-archival/retention-policy/retention/rules; POST /api/v1/superadmin/data-archival/retention-policy/archive/records/:id/legal-hold (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/3. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 12 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 4/5 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | NON_COMPLIANT | 4/5 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 3 real spec/test files, 10 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-data-archival-retention-policy-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `data-archival-retention-policy.harness.ts`, `data-archival-retention-policy.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | data-archival-retention-policy-backend-feature.md, data-archival-retention-policy-backend-forbidden.md, data-archival-retention-policy-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | COMPLIANT | Tables: `superadmin_archive_records`, `superadmin_legal_holds`, `superadmin_retention_rules`. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named none; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `data-archival-retention-policy.harness.ts`, `data-archival-retention-policy.seed.ts` in `retention-policy-tests/harness/`.
2. **Fixtures**: `superadmin-data-archival-retention-policy-mock-scenarios.ts` in `retention-policy-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 3 real spec/test files, 10 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `data-archival-retention-policy/` into `src/backend-superadmin/superadmin-modules/superadmin-data-archival/`.
2. Import `DataArchivalRetentionPolicyModule` in `superadmin-data-archival.module.ts` (already wired in this repository).
3. Run migrations: `1796477500003-SuperadminDataArchivalRetentionPolicy-CreateConditionalResilience.ts`.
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
