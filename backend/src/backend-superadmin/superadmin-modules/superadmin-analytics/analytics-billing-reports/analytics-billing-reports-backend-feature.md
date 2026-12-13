---
feature: "superadmin-analytics-billing-reports"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "analytics-billing-reports-backend-contract.md"
last_verified_date: "2026-12-13"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin analytics-billing-reports Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 HTTP routes under `/api/v1/superadmin/analytics/billing-reports`: `POST /api/v1/superadmin/analytics/billing-reports`, `POST /api/v1/superadmin/analytics/billing-reports/export`, `GET /api/v1/superadmin/analytics/billing-reports`
- **In-Scope**: Business services `superadmin-analytics-billing-reports-authorization.service.ts`, `superadmin-analytics-billing-reports-billing-report-export.service.ts`, `superadmin-analytics-billing-reports-billing-report-overview-query.service.ts`, `superadmin-analytics-billing-reports-execution-authorization.service.ts`, `SuperadminAnalyticsBillingReportsService` and repositories `superadmin-analytics-billing-reports-analytics.repository.ts`, `SuperadminAnalyticsBillingReportsReadRepository`, `superadmin-analytics-billing-reports-search.repository.ts`.
- **In-Scope**: Permission codes `superadmin.analytics.view`.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules `analytics-platform-reports`, `analytics-security-reports`, `analytics-usage-reports` are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `analytics-billing-reports.module.ts` | module | NestJS module wiring for analytics-billing-reports: registers its controllers, services, repositories and mappers. |
| `billing-reports-controllers/superadmin-analytics-billing-reports-command.controller.ts` | controller | Command controller for analytics billing reports & export (Rule 48, ISSUE-036). |
| `billing-reports-controllers/superadmin-analytics-billing-reports.controller.ts` | controller | HTTP boundary of analytics-billing-reports: serves GET /superadmin/analytics/billing-reports; verifies the actor via guards and delegates to SuperadminAnalyticsBillingReportsService (no business logic or SQL). |
| `billing-reports-dto/superadmin-analytics-billing-reports-filter.dto.ts` | dto | Validated `class-validator` query/body filter DTO (`libraryId`, `startDate`, `endDate`, `format`). |
| `billing-reports-dto/superadmin-analytics-billing-reports-billing-report-export-request.dto.ts` | dto | Validated `class-validator` export request DTO (`libraryId`, `startDate`, `endDate`, `exportFormat`). |
| `billing-reports-dto/superadmin-analytics-billing-reports-billing-report-overview-response.dto.ts` | dto | OpenAPI-annotated overview response DTO (`mrrInr`, `arrInr`, `paidMinor`, `totalMinor`, `currency`, `collectionEfficiencyPercent`). |
| `billing-reports-dto/superadmin-analytics-billing-reports-command-response.dto.ts` | dto | OpenAPI-annotated export response DTO (`exportedAt`, `format`, `report`). |
| `billing-reports-exceptions/superadmin-analytics-billing-reports-exceptions.ts` | exceptions | Typed `HttpException` subclasses with `ANALYTICS.BILLING_REPORTS.*` error codes. |
| `billing-reports-mappers/superadmin-analytics-billing-reports-rag.mapper.ts` | mapper | Self-contained RAG markdown projection mapper (Rule 117). |
| `billing-reports-repositories/superadmin-analytics-billing-reports-read.repository.ts` | repository | Executes PostgreSQL read queries on `superadmin_billing_invoices` (`amount_minor`, `payment_status`). |
| `billing-reports-services/superadmin-analytics-billing-reports.service.ts` | service | Application service for analytics-billing-reports (analytics billing reports): orchestrates SuperadminAnalyticsBillingReportsReadRepository; owns no SQL (Rule 7). |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **24** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminAnalyticsBillingReportsCommandController.queryReport` | POST | `/api/v1/superadmin/analytics/billing-reports` | POST analytics-billing-reports (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminAnalyticsBillingReportsCommandController.exportReport` | POST | `/api/v1/superadmin/analytics/billing-reports/export` | POST analytics-billing-reports (export) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminAnalyticsBillingReportsController.getReport` | GET | `/api/v1/superadmin/analytics/billing-reports` | GET analytics-billing-reports (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/superadmin/analytics/billing-reports` | body: validated inside SuperadminAnalyticsBillingReportsService (controller type is unknown) | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `POST /api/v1/superadmin/analytics/billing-reports/export` | body: validated inside SuperadminAnalyticsBillingReportsService (controller type is unknown) | — |
| `GET /api/v1/superadmin/analytics/billing-reports` | query: validated in SuperadminAnalyticsBillingReportsService | — |

### Response Shapes
Response bodies are produced by mapper classes `superadmin-analytics-billing-reports-rag.mapper.ts`, `superadmin-analytics-billing-reports-response.mapper.ts`; no standalone response DTO interface was detected.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): see mapper files above.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/analytics/billing-reports` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/superadmin/analytics/billing-reports**
1. SuperadminAnalyticsBillingReportsCommandController.queryReport runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminAnalyticsBillingReportsService.getReport().
3. SuperadminAnalyticsBillingReportsReadRepository reads/writes `superadmin_billing_invoices`.

**POST /api/v1/superadmin/analytics/billing-reports/export**
1. SuperadminAnalyticsBillingReportsCommandController.exportReport runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminAnalyticsBillingReportsService.getReport().
3. SuperadminAnalyticsBillingReportsReadRepository reads/writes `superadmin_billing_invoices`.

**GET /api/v1/superadmin/analytics/billing-reports**
1. SuperadminAnalyticsBillingReportsController.getReport runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminAnalyticsBillingReportsService.getReport().
3. SuperadminAnalyticsBillingReportsReadRepository reads/writes `superadmin_billing_invoices`.

## 7. Permissions, RBAC & Tenant Isolation Rules
No permission constants declared.

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: no ORM entity classes.
- **Tables referenced by repository SQL**: `superadmin_billing_invoices`.
- **Migrations**: none.
- **Soft-Delete Policy**: 1/3 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `superadmin-analytics-billing-reports-analytics.repository.ts` | none | none | no | no |
| `SuperadminAnalyticsBillingReportsReadRepository` | `superadmin_billing_invoices` | `getInvoiceTotals` | no | no |
| `superadmin-analytics-billing-reports-search.repository.ts` | none | none | no | no |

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
- Mutating routes: `POST /api/v1/superadmin/analytics/billing-reports [idem]`, `POST /api/v1/superadmin/analytics/billing-reports/export [no idem header read]`.

## 14. Error & Exception Registry
No dotted domain error codes were found in this sub-module; see `*-locales/` for message bundles.

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `typeorm`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator`, `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard`, `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor`.
- **Declared host contracts**: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 0I — Source-file count within Gate 3 bounds (3..25 non-spec .ts): NON_COMPLIANT — 29 non-spec .ts files (target 5-20; >25 is a mega-module).
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/analytics/billing-reports/export (PUT replace may be naturally idempotent — owner decision).
  - Rule 12/116 — Swagger @ApiTags + @ApiOperation on all routes: NON_COMPLIANT — Checked via decorator presence per controller/route.
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 7 files lack the two-line header.
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 1/1 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 62 — Explicit return types on service/repository methods: NON_COMPLIANT — 1/1 detected single-line signatures lack a return type.
  - Rule 11/101 — Real unit tests present (not only scaffolds): NON_COMPLIANT — 0 real spec/test files, 10 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: analytics-platform-reports, analytics-security-reports, analytics-usage-reports) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | NON_COMPLIANT | 29 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | COMPLIANT | 0 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 1/3 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | NOT_VERIFIED | No FOR UPDATE found; need concurrency analysis per mutation. |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 3/3 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/analytics/billing-reports/export (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 2/1. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | NON_COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 7 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 1/1 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | NON_COMPLIANT | 1/1 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | NON_COMPLIANT | 0 real spec/test files, 10 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-analytics-billing-reports-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `analytics-billing-reports.harness.ts`, `analytics-billing-reports.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | analytics-billing-reports-backend-feature.md, analytics-billing-reports-backend-forbidden.md, analytics-billing-reports-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | NOT_APPLICABLE | Tables: none. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named none; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `analytics-billing-reports.harness.ts`, `analytics-billing-reports.seed.ts` in `billing-reports-tests/harness/`.
2. **Fixtures**: `superadmin-analytics-billing-reports-mock-scenarios.ts` in `billing-reports-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 0 real spec/test files, 10 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `analytics-billing-reports/` into `src/backend-superadmin/superadmin-modules/superadmin-analytics/`.
2. Import `AnalyticsBillingReportsModule` in `superadmin-analytics.module.ts` (already wired in this repository).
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
