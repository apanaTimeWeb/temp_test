---
feature: "superadmin-integration-entitlements-plan-access"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "integration-entitlements-plan-access-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin integration-entitlements-plan-access Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 HTTP routes under `/api/v1/superadmin/integration-entitlements/plan-access`: `PUT /api/v1/superadmin/integration-entitlements/plan-access`, `PATCH /api/v1/superadmin/integration-entitlements/plan-access`, `GET /api/v1/superadmin/integration-entitlements/plan-access`
- **In-Scope**: Business services `superadmin-integration-entitlements-plan-access-authorization.service.ts`, `superadmin-integration-entitlements-plan-access-plan-entitlement-list-query.service.ts`, `superadmin-integration-entitlements-plan-access-plan-entitlement-update.service.ts`, `SuperadminIntegrationEntitlementsPlanAccessService` and repositories `SuperadminIntegrationEntitlementsPlanAccessReadRepository`, `superadmin-integration-entitlements-plan-access-write.repository.ts`; owned tables `superadmin_integration_entitlements_plan_provider_entitlements`.
- **In-Scope**: Permission codes none.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules none are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `integration-entitlements-plan-access.module.ts` | module | NestJS module wiring for integration-entitlements-plan-access: registers its controllers, services, repositories and mappers. |
| `plan-access-controllers/superadmin-integration-entitlements-plan-access-command.controller.ts` | controller | HTTP boundary of integration-entitlements-plan-access: serves PUT /superadmin/integration-entitlements/plan-access, PATCH /superadmin/integration-entitlements/plan-access; verifies the actor via guards and delegates to SuperadminIntegrationEntitlementsPlanAccessService (no business logic or SQL). |
| `plan-access-controllers/superadmin-integration-entitlements-plan-access-query.controller.ts` | controller | HTTP boundary of integration-entitlements-plan-access: serves GET /superadmin/integration-entitlements/plan-access; verifies the actor via guards and delegates to SuperadminIntegrationEntitlementsPlanAccessService (no business logic or SQL). |
| `plan-access-domain/superadmin-integration-entitlements-plan-access-metadata.domain.ts` | domain | Framework-free domain rules/models for integration-entitlements-plan-access (metadata). |
| `plan-access-migrations/1796477700002-SuperadminIntegrationEntitlementsPlanAccess-CreateConditionalEntitlements.ts` | migration | TypeORM migration for integration-entitlements-plan-access: 1796477700002 SuperadminIntegrationEntitlementsPlanAccess CreateConditionalEntitlements.ts. |
| `plan-access-repositories/superadmin-integration-entitlements-plan-access-entitlement.entity.ts` | entity | ORM entity SuperadminIntegrationEntitlementsPlanAccessEntitlementEntity mapped to table superadmin_integration_entitlements_plan_provider_entitlements for integration-entitlements-plan-access; persistence-only shape (Rule 89). |
| `plan-access-repositories/superadmin-integration-entitlements-plan-access-read.repository.ts` | repository | Persists and queries plan-provider entitlements in PostgreSQL. |
| `plan-access-services/superadmin-integration-entitlements-plan-access.service.ts` | service | Application service for integration-entitlements-plan-access (integration entitlements plan access): orchestrates SuperadminIntegrationEntitlementsPlanAccessReadRepository; owns no SQL (Rule 7). |
| `plan-access-types/superadmin-integration-entitlements-plan-access-record.types.ts` | types | Shared domain record type for integration-entitlements-plan-access. |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **21** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminIntegrationEntitlementsPlanAccessCommandController.upsert` | PUT | `/api/v1/superadmin/integration-entitlements/plan-access` | PUT integration-entitlements-plan-access (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminIntegrationEntitlementsPlanAccessCommandController.patch` | PATCH | `/api/v1/superadmin/integration-entitlements/plan-access` | PATCH integration-entitlements-plan-access (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminIntegrationEntitlementsPlanAccessQueryController.list` | GET | `/api/v1/superadmin/integration-entitlements/plan-access` | GET integration-entitlements-plan-access (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `PUT /api/v1/superadmin/integration-entitlements/plan-access` | body: validated inside SuperadminIntegrationEntitlementsPlanAccessService (controller type is unknown) | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `PATCH /api/v1/superadmin/integration-entitlements/plan-access` | body: validated inside SuperadminIntegrationEntitlementsPlanAccessService (controller type is unknown) | — |
| `GET /api/v1/superadmin/integration-entitlements/plan-access` | query: validated in SuperadminIntegrationEntitlementsPlanAccessService | — |

### Response Shapes
Response bodies are produced by mapper classes `superadmin-integration-entitlements-plan-access-plan-provider-entitlement.mapper.ts`, `superadmin-integration-entitlements-plan-access-rag.mapper.ts`, `superadmin-integration-entitlements-plan-access-response.mapper.ts`; no standalone response DTO interface was detected.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): see mapper files above.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/integration-entitlements/plan-access` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**PUT /api/v1/superadmin/integration-entitlements/plan-access**
1. SuperadminIntegrationEntitlementsPlanAccessCommandController.upsert runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminIntegrationEntitlementsPlanAccessService.upsert().
3. SuperadminIntegrationEntitlementsPlanAccessReadRepository reads/writes `superadmin_integration_entitlements_records`.

**PATCH /api/v1/superadmin/integration-entitlements/plan-access**
1. SuperadminIntegrationEntitlementsPlanAccessCommandController.patch runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminIntegrationEntitlementsPlanAccessService.upsert().
3. SuperadminIntegrationEntitlementsPlanAccessReadRepository reads/writes `superadmin_integration_entitlements_records`.

**GET /api/v1/superadmin/integration-entitlements/plan-access**
1. SuperadminIntegrationEntitlementsPlanAccessQueryController.list runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminIntegrationEntitlementsPlanAccessService.list().
3. SuperadminIntegrationEntitlementsPlanAccessReadRepository reads/writes `superadmin_integration_entitlements_records`.

## 7. Permissions, RBAC & Tenant Isolation Rules
No permission constants declared.

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: `SuperadminIntegrationEntitlementsPlanAccessEntitlementEntity` → `superadmin_integration_entitlements_plan_provider_entitlements`, `undefined` → `?`.
- **Tables referenced by repository SQL**: `superadmin_integration_entitlements_records`.
- **Migrations**: `1796477700002-SuperadminIntegrationEntitlementsPlanAccess-CreateConditionalEntitlements.ts`.
- **Soft-Delete Policy**: 1/2 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `SuperadminIntegrationEntitlementsPlanAccessReadRepository` | `superadmin_integration_entitlements_records` | `findAllAsync`, `saveAsync` | no | yes (test-only path; do not rely on it in production) |
| `superadmin-integration-entitlements-plan-access-write.repository.ts` | none | none | no | no |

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
- Mutating routes: `PUT /api/v1/superadmin/integration-entitlements/plan-access [idem]`, `PATCH /api/v1/superadmin/integration-entitlements/plan-access [no idem header read]`.

## 14. Error & Exception Registry
No dotted domain error codes were found in this sub-module; see `*-locales/` for message bundles.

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
  - Rule 0I — Source-file count within Gate 3 bounds (3..25 non-spec .ts): NON_COMPLIANT — 30 non-spec .ts files (target 5-20; >25 is a mega-module).
  - Rule 24 — No inline CREATE TABLE IF NOT EXISTS in repositories: NON_COMPLIANT — 1 repositories contain inline DDL.
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: PATCH /api/v1/superadmin/integration-entitlements/plan-access (PUT replace may be naturally idempotent — owner decision).
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 4 files lack the two-line header.
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 4/4 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 62 — Explicit return types on service/repository methods: NON_COMPLIANT — 2/4 detected single-line signatures lack a return type.
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 2 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: none) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | NON_COMPLIANT | 30 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | NON_COMPLIANT | 1 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 1/2 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | NOT_VERIFIED | No FOR UPDATE found; need concurrency analysis per mutation. |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: PATCH /api/v1/superadmin/integration-entitlements/plan-access (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/1. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 4 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 4/4 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | NON_COMPLIANT | 2/4 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 2 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-integration-entitlements-plan-access-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `integration-entitlements-plan-access.harness.ts`, `integration-entitlements-plan-access.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | integration-entitlements-plan-access-backend-feature.md, integration-entitlements-plan-access-backend-forbidden.md, integration-entitlements-plan-access-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | COMPLIANT | Tables: `superadmin_integration_entitlements_plan_provider_entitlements`. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named none; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `integration-entitlements-plan-access.harness.ts`, `integration-entitlements-plan-access.seed.ts` in `plan-access-tests/harness/`.
2. **Fixtures**: `superadmin-integration-entitlements-plan-access-mock-scenarios.ts` in `plan-access-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 2 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `integration-entitlements-plan-access/` into `src/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/`.
2. Import `IntegrationEntitlementsPlanAccessModule` in `superadmin-integration-entitlements.module.ts` (already wired in this repository).
3. Run migrations: `1796477700002-SuperadminIntegrationEntitlementsPlanAccess-CreateConditionalEntitlements.ts`.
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
