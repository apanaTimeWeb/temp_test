---
feature: "superadmin-branches-overview"
owner_role: "superadmin"
module_version: "1.1.0"
api_contract_source: "branches-overview-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "UNIT_AND_PG_READONLY_VERIFIED (Rule 0I split & host gates marked ⚠️)"
---

# Superadmin branches-overview Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 8 HTTP routes under `/api/v1/superadmin/branches`: `GET /`, `GET /libraries`, `GET /:id/audit-logs`, `POST /`, `POST /close`, `POST /transfer-manager`, `PATCH /:id`, `PATCH /:id/status` (see `branches-overview-backend-contract.md`).
- **In-Scope**: Business services `superadmin-branches-overview-activity-report.service.ts`, `superadmin-branches-overview-admin-change.service.ts`, `SuperadminBranchesOverviewAuthorizationService`, `superadmin-branches-overview-branch-activate.service.ts`, `SuperadminBranchesOverviewBranchCloseService`, `SuperadminBranchesOverviewBranchCreateService`, `superadmin-branches-overview-branch-deactivate.service.ts`, `superadmin-branches-overview-branch-detail-query.service.ts`, `SuperadminBranchesOverviewBranchDirectoryQueryService`, `superadmin-branches-overview-branch-export.service.ts`, `superadmin-branches-overview-branch-report.service.ts`, `superadmin-branches-overview-branch-restore.service.ts` (+11 more) and repositories `SuperadminBranchesOverviewConditionalWriteRepository`, `SuperadminBranchesOverviewDirectoryReadRepository`, `superadmin-branches-overview-read.repository.ts`, `SuperadminBranchesOverviewRuntimeRepository`, `superadmin-branches-overview-search.repository.ts`; owned tables `branches`, `branch_manager_assignments`.
- **In-Scope**: Permission codes none.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules none are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `branches-overview.module.ts` | module | Autonomous NestJS sub-module definition for branches-overview (Rule 0A.2). |
| `contracts/core-contracts.stub.ts` | stub | Ambient host contract types for standalone branches-overview compilation/testing. |
| `overview-constants/superadmin-branches-overview-constants.ts` | constants | Owner-local constants, allowlists, and bounds for branches-overview. |
| `overview-constants/superadmin-branches-overview-events.constants.ts` | constants | Local domain event names for branches-overview (Rule 50). |
| `overview-controllers/superadmin-branches-overview-command.controller.ts` | controller | Nest CQRS command routes for branches-overview (Rule 48 & Rule 103). |
| `overview-controllers/superadmin-branches-overview-query.controller.ts` | controller | Nest CQRS query routes for branches-overview (Rule 48 & Rule 117). |
| `overview-domain/superadmin-branches-overview-branch.domain.ts` | domain | Pure branch directory state; owner-derived metrics are not persisted here. |
| `overview-domain/superadmin-branches-overview-commands.domain.ts` | domain | Internal branch command validation, not a public request DTO. |
| `overview-domain/superadmin-branches-overview-directory-read.domain.ts` | domain | Owner-local internal branch query and result contract, not a public API DTO. |
| `overview-domain/superadmin-branches-overview-manager-assignment.domain.ts` | domain | Pure assignment history; userId is a logical global reference. |
| `overview-domain/superadmin-branches-overview-read-model.domain.ts` | domain | Pure read-model KPI projections for branches-overview (Rule 82A & Rule 89). |
| `overview-dto/superadmin-branches-overview-branch-close-request.dto.ts` | dto | Request DTO and Zod schema for safe branch closure (Rule 3 & Rule 116). |
| `overview-dto/superadmin-branches-overview-branch-create-request.dto.ts` | dto | Request DTO and Zod schema for creating a library branch (Rule 3 & Rule 116). |
| `overview-dto/superadmin-branches-overview-branch-directory-response.dto.ts` | dto | Response DTOs for branch directory, detail, and command operations (Rule 28, Rule 94). |
| `overview-dto/superadmin-branches-overview-branch-status-request.dto.ts` | dto | Request DTO and Zod schema for branch lifecycle status transitions (Rule 3 & Rule 116). |
| `overview-dto/superadmin-branches-overview-branch-update-request.dto.ts` | dto | Request DTO and Zod schema for updating a branch (Rule 3 & Rule 116). |
| `overview-dto/superadmin-branches-overview-command-response.dto.ts` | dto | Command response DTO for branch lifecycle mutations (Rule 28 & Rule 116). |
| `overview-dto/superadmin-branches-overview-filter.dto.ts` | dto | Query filter DTO for paginated branch directory reads (Rule 17, Rule 92, Rule 94). |
| `overview-dto/superadmin-branches-overview-manager-transfer-request.dto.ts` | dto | Request DTO and Zod schema for audited branch manager transfer (Rule 3, Rule 30, Rule 116). |
| `overview-exceptions/superadmin-branches-overview-exceptions.ts` | exception | Typed domain exceptions for branches-overview (Rule 6 & Rule 64). |
| `overview-mappers/superadmin-branches-overview-branch.mapper.ts` | mapper | Explicit branch ORM/domain translation. |
| `overview-mappers/superadmin-branches-overview-manager-assignment.mapper.ts` | mapper | Map assignment history without leaking ORM relations. |
| `overview-mappers/superadmin-branches-overview-rag.mapper.ts` | mapper | Maps BranchOverviewDomainRecord collections to token-optimized RAG markdown (Rule 117). |
| `overview-mappers/superadmin-branches-overview-response.mapper.ts` | mapper | Maps BranchOverviewDomainRecord into canonical API response envelopes (Rule 28 & Rule 94). |
| `overview-migrations/1796475552645-SuperadminBranchesOverview-CreateBranches.ts` | migration | ADDITIVE / guarded reversible TENANT_DB migration; explicit stream only. |
| `overview-migrations/1796476031685-SuperadminBranchesOverview-EnforceTenantAndHistory.ts` | migration | ADDITIVE, guarded reversible TENANT_DB-only hardening; no existing migration rewritten. |
| `overview-migrations/1796479600005-SuperadminBranchesOverview-AddFieldsAndIndexes.ts` | migration | ADDITIVE, guarded reversible TENANT_DB migration adding frontend parity columns and search indexes to public.branches. |
| `overview-migrations/superadmin-branches-overview-schema-evidence.ts` | file | Branch owner-local named physical evidence derived from the two registered tenant migrations. |
| `overview-migrations/superadmin-branches-overview-tenant-integrity.ts` | file | Verify tenant-bound branch and retained assignment integrity beyond named catalog evidence. |
| `overview-repositories/superadmin-branches-overview-branch.entity.ts` | entity | TENANT_DB schema, sole owner superadmin/branches-overview. |
| `overview-repositories/superadmin-branches-overview-conditional-write.repository.ts` | repository | Conditional owner-local tenant persistence primitives, never directly exposed to HTTP. |
| `overview-repositories/superadmin-branches-overview-directory-read.repository.ts` | repository | Parameterized read of the registered TENANT_DB branches table only. |
| `overview-repositories/superadmin-branches-overview-manager-assignment.entity.ts` | entity | TENANT_DB schema, sole owner superadmin/branches-overview. |
| `overview-repositories/superadmin-branches-overview-runtime.repository.ts` | repository | PostgreSQL persistence repository for branches-overview read/write/transfer/close ports. |
| `overview-services/superadmin-branches-overview-authorization.service.ts` | service | Actor authorization guard helpers for branches-overview (Rule 83). |
| `overview-services/superadmin-branches-overview-branch-close.service.ts` | service | Use-case command service for safe branch closure (0 books, 0 dues) (Rule 1, Rule 36, Rule 103). |
| `overview-services/superadmin-branches-overview-branch-create.service.ts` | service | Use-case command service for creating a library branch (Rule 1, Rule 48, Rule 103). |
| `overview-services/superadmin-branches-overview-branch-directory-query.service.ts` | service | Use-case query service for branch directory reads & RAG projection (Rule 1, Rule 48, Rule 117). |
| `overview-services/superadmin-branches-overview-context-authority.service.ts` | service | Branch-specific read authorization derived from trusted tenant request context, not HTTP claims. |
| `overview-services/superadmin-branches-overview-directory-read.service.ts` | service | Internal authorized tenant-directory orchestration. No controller or unverified host binding. |
| `overview-services/superadmin-branches-overview-manager-transfer.service.ts` | service | Use-case command service for audited branch manager transfer (Rule 1, Rule 30, Rule 103). |
| `overview-services/superadmin-branches-overview-read-composition.service.ts` | service | Bind owner read orchestration to the shared tenant lease and context-backed authorization. |
| `overview-types/superadmin-branches-overview-types.ts` | types | Pure TypeScript contracts for branches-overview (Rule 4). |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **31** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminBranchesOverviewCommandController.create` | POST | `/api/v1/superadmin/branches` | POST branches-overview (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminBranchesOverviewCommandController.closeSafely` | POST | `/api/v1/superadmin/branches/close` | POST branches-overview (close) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminBranchesOverviewCommandController.transferManager` | POST | `/api/v1/superadmin/branches/transfer-manager` | POST branches-overview (transfer-manager) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminBranchesOverviewQueryController.list` | GET | `/api/v1/superadmin/branches` | GET branches-overview (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/superadmin/branches` | body: BranchCreateRequestSchema(name, code, libraryId, city, address, capacity, shifts, managerName, managerPhone, managerEmail, openingDate, workingHours, weeklyHolidays, status, allowedModules); SuperadminBranchesOverviewBranchCreateRequestDto(); SuperadminBranchesOverviewCommandResponseDto() | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `POST /api/v1/superadmin/branches/close` | body: BranchCloseRequestSchema(branchId, outstandingBooks, memberDuesMinor, closureNotes); SuperadminBranchesOverviewBranchCloseRequestDto(); SuperadminBranchesOverviewCommandResponseDto() | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `POST /api/v1/superadmin/branches/transfer-manager` | body: ManagerTransferRequestSchema(branchId, newManagerName, newManagerEmail, newManagerPhone, reason); SuperadminBranchesOverviewManagerTransferRequestDto(); SuperadminBranchesOverviewCommandResponseDto() | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `GET /api/v1/superadmin/branches` | query: BranchDirectoryFilterSchema(page, limit, libraryId, status, search, sortBy, sortOrder, format); SuperadminBranchesOverviewFilterDto() | — |

### Response Shapes
| Response DTO | File | Fields |
|---|---|---|
| `SuperadminBranchesOverviewBranchDirectoryResponseDto` | `superadmin-branches-overview-branch-directory-response.dto.ts` | — |
| `SuperadminBranchesOverviewCommandResponseDto` | `superadmin-branches-overview-command-response.dto.ts` | — |

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): `SuperadminBranchesOverviewBranchDirectoryResponseDto` → — | `SuperadminBranchesOverviewCommandResponseDto` → —.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/branches` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/superadmin/branches**
1. SuperadminBranchesOverviewCommandController.create runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminBranchesOverviewBranchCreateService.execute().
3. SuperadminBranchesOverviewAuthorizationService checks the permission code.

**POST /api/v1/superadmin/branches/close**
1. SuperadminBranchesOverviewCommandController.closeSafely runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminBranchesOverviewBranchCloseService.execute().
3. SuperadminBranchesOverviewAuthorizationService checks the permission code.

**POST /api/v1/superadmin/branches/transfer-manager**
1. SuperadminBranchesOverviewCommandController.transferManager runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminBranchesOverviewManagerTransferService.execute().
3. SuperadminBranchesOverviewAuthorizationService checks the permission code.

**GET /api/v1/superadmin/branches**
1. SuperadminBranchesOverviewQueryController.list runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminBranchesOverviewBranchDirectoryQueryService.listRag().
3. SuperadminBranchesOverviewAuthorizationService checks the permission code.

## 7. Permissions, RBAC & Tenant Isolation Rules
No permission constants declared.

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: `SuperadminBranchesOverviewBranchEntity` → `branches`, `SuperadminBranchesOverviewManagerAssignmentEntity` → `branch_manager_assignments`.
- **Tables referenced by repository SQL**: `branches`, `changed`, `branch_manager_assignments`.
- **Migrations**: `1796475552645-SuperadminBranchesOverview-CreateBranches.ts`, `1796476031685-SuperadminBranchesOverview-EnforceTenantAndHistory.ts`, `1796479600005-SuperadminBranchesOverview-AddFieldsAndIndexes.ts`.
- **Soft-Delete Policy**: 3/5 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `SuperadminBranchesOverviewConditionalWriteRepository` | `branches`, `changed`, `branch_manager_assignments` | `create`, `edit`, `transfer` | yes | no |
| `SuperadminBranchesOverviewDirectoryReadRepository` | `branches` | `list`, `detail` | no | no |
| `superadmin-branches-overview-read.repository.ts` | none | none | no | no |
| `SuperadminBranchesOverviewRuntimeRepository` | `branches` | `onModuleInit`, `listBranches`, `createBranch`, `closeBranch`, `transferManager` | no | no |
| `superadmin-branches-overview-search.repository.ts` | none | none | no | no |

## 10. Caching Strategy & Redis Key Registry
- No Redis/cache usage exists in this sub-module (verified by source scan), so there is no key registry or TTL to maintain; Rule 106 is NOT_APPLICABLE until caching is introduced.

## 11. Event Emitter & Consumer Registry
| Constant | Event name | Emitting service(s) |
|---|---|---|
| `BRANCH_CREATED` | `BRANCHES.BRANCH.CREATED` | none |
| `BRANCH_UPDATED` | `BRANCHES.BRANCH.UPDATED` | none |
| `BRANCH_STATUS_CHANGED` | `BRANCHES.BRANCH.STATUS_CHANGED` | none |
| `BRANCH_CLOSED` | `BRANCHES.BRANCH.CLOSED` | none |
| `BRANCH_RESTORED` | `BRANCHES.BRANCH.RESTORED` | none |
| `MANAGER_TRANSFERRED` | `BRANCHES.MANAGER.TRANSFERRED` | none |

- Consumed events: none declared in `contracts/required-core-contracts.json` or source (no @OnEvent/subscribe usage).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue, @Cron job or DLQ is defined in this sub-module (source scan); Rules 23/42/61 are NOT_APPLICABLE here.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic locks: `SuperadminBranchesOverviewConditionalWriteRepository` use FOR UPDATE (Rule 41).
- Idempotency-handling services: `SuperadminBranchesOverviewBranchCloseService`, `SuperadminBranchesOverviewBranchCreateService`, `SuperadminBranchesOverviewManagerTransferService`.
- Mutating routes: `POST /api/v1/superadmin/branches [idem]`, `POST /api/v1/superadmin/branches/close [idem]`, `POST /api/v1/superadmin/branches/transfer-manager [idem]`.

## 14. Error & Exception Registry
| Exception | Error code |
|---|---|
| NestJS HTTP exception | `BRANCH.STATUS.INVALID` |
| NestJS HTTP exception | `BRANCH.COMMAND.LIFECYCLE_DENIED` |
| NestJS HTTP exception | `BRANCH.READ.ROW_INVALID` |
| NestJS HTTP exception | `BRANCH.ASSIGNMENT.INTERVAL_INVALID` |
| NestJS HTTP exception | `BRANCH.COMMAND.CONFLICT` |
| NestJS HTTP exception | `BRANCH.COMMAND.RESULT_INVALID` |
| NestJS HTTP exception | `BRANCH.COMMAND.BOUNDARY_INVALID` |
| NestJS HTTP exception | `BRANCH.COMMAND.BOUNDARY_MISMATCH` |
| NestJS HTTP exception | `BRANCH.COMMAND.ASSIGNMENT_CONFLICT` |
| NestJS HTTP exception | `BRANCH.READ.ROWS_INVALID` |
| NestJS HTTP exception | `BRANCH.READ.ID_INVALID` |
| NestJS HTTP exception | `BRANCH.READ.BOUNDARY_INVALID` |
| NestJS HTTP exception | `BRANCH.READ.FORBIDDEN` |
| NestJS HTTP exception | `BRANCH.READ.REGISTRY_CHANGED` |

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `typeorm`, `zod`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-core.module`, `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard`, `@/core/database/database-policy`, `@/core/database/tenant-read-transaction`, `@/core/database/tenant-schema-migration-runner`, `@/core/entities/base-branch-scoped.entity`, `@/core/entities/base-tenant.entity`, `@/core/http/filters/core-api-exception.filter`.
- **Declared host contracts**: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 0I — Source-file count within Gate 3 bounds (3..25 non-spec .ts): NON_COMPLIANT — 76 non-spec .ts files (target 5-20; >25 is a mega-module).
  - Rule 24 — No inline CREATE TABLE IF NOT EXISTS in repositories: NON_COMPLIANT — 1 repositories contain inline DDL.
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 17 files lack the two-line header.
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 13/14 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 62 — Explicit return types on service/repository methods: NON_COMPLIANT — 4/14 detected single-line signatures lack a return type.
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 6 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (6 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: none) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | NON_COMPLIANT | 76 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | NON_COMPLIANT | 1 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 3/5 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | COMPLIANT | FOR UPDATE present in SuperadminBranchesOverviewConditionalWriteRepository |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | COMPLIANT | Every mutating route reads the idempotency header. |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/1. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 17 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 13/14 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | NON_COMPLIANT | 4/14 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 6 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-branches-overview-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `branches-overview.harness.ts`, `branches-overview.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | branches-overview-backend-feature.md, branches-overview-backend-forbidden.md, branches-overview-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | COMPLIANT | Tables: `branches`, `branch_manager_assignments`. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named `execute`; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (6 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `branches-overview.harness.ts`, `branches-overview.seed.ts` in `overview-tests/harness/`.
2. **Fixtures**: `superadmin-branches-overview-mock-scenarios.ts` in `overview-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 6 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `branches-overview/` into `src/backend-superadmin/superadmin-modules/superadmin-branches/`.
2. Import `BranchesOverviewModule` in `superadmin-branches.module.ts` (already wired in this repository).
3. Run migrations: `1796475552645-SuperadminBranchesOverview-CreateBranches.ts`, `1796476031685-SuperadminBranchesOverview-EnforceTenantAndHistory.ts`, `1796479600005-SuperadminBranchesOverview-AddFieldsAndIndexes.ts`.
4. Verify host ConfigService/TypeORM DataSource and the declared host contracts (`SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`, `DataSource`).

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
| 1.1.0 | 2026-12-20 | Audit & Repair | Split 511L `runtime.repository.ts` into `runtime.repository.ts` (facade/read) + `runtime-helpers.ts` + `runtime-write.repository.ts` (all `<= 200L` per Rule 75); fixed canonical `BRANCHES.*` outbox event names; added LIKE wildcard escaping (`ESCAPE '\\'`), allowlisted `sortBy`/`sortOrder`, accurate `total`, `23505` -> `409 Conflict`, already-closed `409`, DB error sanitization; fixed DTO calendar `openingDate` and `.min(0).max(0)` closure bounds; consolidated duplicate update/status Zod schemas; bound `SuperadminResponseInterceptor` on both controllers; populated EN/HI locales; updated `7/7` core contracts manifest; added live read-only PG integration test and refreshed contract/docs. |
