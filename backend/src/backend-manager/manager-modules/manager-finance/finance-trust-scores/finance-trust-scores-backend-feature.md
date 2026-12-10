---
feature: "manager-finance-trust-scores"
owner_role: "manager"
module_version: "1.0.0"
api_contract_source: "finance-trust-scores-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Manager finance-trust-scores Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 HTTP routes under `/api/v1/manager/finance/trust-scores`: `GET /api/v1/manager/finance/trust-scores`, `GET /api/v1/manager/finance/trust-scores/export-csv`, `GET /api/v1/manager/finance/trust-scores/:smartId`
- **In-Scope**: Business services `ManagerFinanceTrustScoresService` and repositories `ManagerFinanceTrustScoresRepository`; owned tables `manager_member_trust_scores`.
- **In-Scope**: Permission codes none.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/manager-core concerns; sibling sub-modules `finance-auto-suspend`, `finance-collect-fee`, `finance-fines-payments`, `finance-payment-promises`, `finance-renewals`, `finance-security-deposits`, `finance-subscriptions` are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `finance-trust-scores.module.ts` | module | Autonomous sub-module NestJS registration for finance-trust-scores (Rule 0A.2). |
| `trust-scores-constants/manager-finance-trust-scores.constants.ts` | constants | Constants and error codes for manager member trust scores. |
| `trust-scores-controllers/manager-finance-trust-scores.controller.ts` | controller | Query controller for manager member trust scores (Rule 48). |
| `trust-scores-domain/manager-finance-trust-scores.domain.ts` | domain | Domain contracts for manager member trust scores. |
| `trust-scores-dto/manager-finance-trust-scores.dto.ts` | dto | Validated query DTO for manager member trust scores. |
| `trust-scores-exceptions/manager-finance-trust-scores.exceptions.ts` | exception | Typed exceptions for manager member trust scores. |
| `trust-scores-mappers/manager-finance-trust-scores-rag.mapper.ts` | mapper | AI/RAG structured projection mapper for manager-finance-trust-scores (Rule 117). |
| `trust-scores-mappers/manager-finance-trust-scores.mapper.ts` | mapper | Pure domain-persistence mapper for manager-finance-trust-scores (Rule 89). |
| `trust-scores-repositories/manager-finance-trust-scores-score.entity.ts` | entity | TENANT_DB entity for member payment reliability & trust scores (Rule 39A). |
| `trust-scores-repositories/manager-finance-trust-scores.repository.ts` | repository | Parameterized SQL repository for manager member trust scores (manager_member_trust_scores). |
| `trust-scores-services/manager-finance-trust-scores.service.ts` | service | Service orchestrating manager member trust score reads and CSV export. |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **1** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `ManagerFinanceTrustScoresQueryController.listTrustScores` | GET | `/api/v1/manager/finance/trust-scores` | — | JwtAuthGuard, RolesGuard | ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN |
| `ManagerFinanceTrustScoresQueryController.exportCsv` | GET | `/api/v1/manager/finance/trust-scores/export-csv` | — | JwtAuthGuard, RolesGuard | ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN |
| `ManagerFinanceTrustScoresQueryController.getBySmartId` | GET | `/api/v1/manager/finance/trust-scores/:smartId` | — | JwtAuthGuard, RolesGuard | ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `GET /api/v1/manager/finance/trust-scores` | query: ManagerTrustScoresQueryDto(branchId, badge) | — |
| `GET /api/v1/manager/finance/trust-scores/export-csv` | query: ManagerTrustScoresQueryDto(branchId, badge) | — |
| `GET /api/v1/manager/finance/trust-scores/:smartId` | path/none | — |

### Response Shapes
Response bodies are produced by mapper classes `manager-finance-trust-scores-rag.mapper.ts`, `manager-finance-trust-scores.mapper.ts`; no standalone response DTO interface was detected.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): see mapper files above.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/manager/finance/trust-scores`, `GET /api/v1/manager/finance/trust-scores/export-csv` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**GET /api/v1/manager/finance/trust-scores**
1. ManagerFinanceTrustScoresQueryController.listTrustScores runs guards (JwtAuthGuard, RolesGuard) and resolves the verified actor.
2. delegates to ManagerFinanceTrustScoresService.listTrustScores().
3. ManagerFinanceTrustScoresRepository reads/writes `manager_member_trust_scores`, `admin_members`.

**GET /api/v1/manager/finance/trust-scores/export-csv**
1. ManagerFinanceTrustScoresQueryController.exportCsv runs guards (JwtAuthGuard, RolesGuard) and resolves the verified actor.
2. delegates to ManagerFinanceTrustScoresService.exportCsv().
3. ManagerFinanceTrustScoresRepository reads/writes `manager_member_trust_scores`, `admin_members`.

**GET /api/v1/manager/finance/trust-scores/:smartId**
1. ManagerFinanceTrustScoresQueryController.getBySmartId runs guards (JwtAuthGuard, RolesGuard) and resolves the verified actor.
2. delegates to ManagerFinanceTrustScoresService.getBySmartId().
3. ManagerFinanceTrustScoresRepository reads/writes `manager_member_trust_scores`, `admin_members`.

## 7. Permissions, RBAC & Tenant Isolation Rules
No permission constants declared.

- Controller guards: `JwtAuthGuard, RolesGuard`; roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`.
- Tenant scope: platform-scoped (manager) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: `ManagerFinanceTrustScoresScoreEntity` → `manager_member_trust_scores`.
- **Tables referenced by repository SQL**: `manager_member_trust_scores`, `admin_members`.
- **Migrations**: none.
- **Soft-Delete Policy**: 1/1 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `ManagerFinanceTrustScoresRepository` | `manager_member_trust_scores`, `admin_members` | `listTrustScores`, `getBySmartIdOrMemberId` | no | no |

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
No dotted domain error codes were found in this sub-module; see `*-locales/` for message bundles.

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm`.
- **Core contracts imported**: `@/backend-manager/manager-core/manager-decorators/manager-roles.decorator`, `@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator`, `@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard`, `@/backend-manager/manager-core/manager-guards/manager-roles.guard`, `@/core/dto/pagination-query.dto`, `@/core/entities/base-branch-scoped.entity`, `@/core/types/api-response.types`, `@/core/utils/pagination.utils`.
- **Declared host contracts**: none.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 117 — RAG projection for query routes: PARTIALLY_COMPLIANT — rag mapper present: true; GET routes with rag/format handling: 0/3.
  - Rule 12/116 — Swagger @ApiTags + @ApiOperation on all routes: NON_COMPLIANT — Checked via decorator presence per controller/route.
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 1 files lack the two-line header.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-manager/manager-modules/manager-finance/finance-trust-scores/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: finance-auto-suspend, finance-collect-fee, finance-fines-payments, finance-payment-promises, finance-renewals, finance-security-deposits, finance-subscriptions) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | COMPLIANT | 16 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | COMPLIANT | 0 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 1/1 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | NOT_VERIFIED | No FOR UPDATE found; need concurrency analysis per mutation. |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 1/1 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | COMPLIANT | Every mutating route reads the idempotency header. |
| 117 | RAG projection for query routes | PARTIALLY_COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 0/3. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | NON_COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 1 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NOT_APPLICABLE | 0/0 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | NOT_APPLICABLE | 0/0 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | COMPLIANT | 1 real spec/test files, 0 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `manager-finance-trust-scores-8states.fixture.ts`, `manager-finance-trust-scores-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `finance-trust-scores.seed.ts`, `manager-finance-trust-scores.harness.ts`. |
| 19 | Documentation trio present | COMPLIANT | finance-trust-scores-backend-feature.md, finance-trust-scores-backend-forbidden.md, finance-trust-scores-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 0 contracts declared. |
| 60/66 | Table names plural snake_case | COMPLIANT | Tables: `manager_member_trust_scores`. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named none; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `finance-trust-scores.seed.ts`, `manager-finance-trust-scores.harness.ts` in `trust-scores-tests/harness/`.
2. **Fixtures**: `manager-finance-trust-scores-8states.fixture.ts`, `manager-finance-trust-scores-mock-scenarios.ts` in `trust-scores-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-manager/manager-modules/manager-finance/finance-trust-scores/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 1 real spec/test files, 0 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `finance-trust-scores/` into `src/backend-manager/manager-modules/manager-finance/`.
2. Import `FinanceTrustScoresModule` in `manager-finance.module.ts` (already wired in this repository).
3. Run migrations: none.
4. Verify host ConfigService/TypeORM DataSource and the declared host contracts (none).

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
