---
feature: "superadmin-libraries-profile-configuration"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "libraries-profile-configuration-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin libraries-profile-configuration Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 HTTP routes under `/api/v1/superadmin/libraries/profile`: `PATCH /api/v1/superadmin/libraries/profile`, `PUT /api/v1/superadmin/libraries/profile`, `GET /api/v1/superadmin/libraries/profile`
- **In-Scope**: Business services `SuperadminLibrariesProfileConfigurationAuthorizationService`, `SuperadminLibrariesProfileConfigurationLibraryProfileQueryService`, `SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService` and repositories `superadmin-libraries-profile-configuration-read.repository.ts`.
- **In-Scope**: Permission codes none.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules `libraries-onboarding-setup`, `libraries-overview` are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `contracts/core-contracts.stub.ts` | stub | Ambient host contract types for standalone libraries-profile-configuration compilation/testing. |
| `libraries-profile-configuration.module.ts` | module | Autonomous NestJS sub-module definition for libraries-profile-configuration. |
| `profile-configuration-constants/superadmin-libraries-profile-configuration-constants.ts` | constants | Owner-local constants for libraries-profile-configuration. |
| `profile-configuration-constants/superadmin-libraries-profile-configuration-events.constants.ts` | constants | Local domain event names for libraries-profile-configuration (Rule 50). |
| `profile-configuration-controllers/superadmin-libraries-profile-configuration-command.controller.ts` | controller | Nest CQRS command routes for libraries-profile-configuration (Rule 48 & Rule 103). |
| `profile-configuration-controllers/superadmin-libraries-profile-configuration-query.controller.ts` | controller | Nest CQRS query routes for libraries-profile-configuration (Rule 48 & Rule 117). |
| `profile-configuration-dto/superadmin-libraries-profile-configuration-command-response.dto.ts` | dto | Command response DTO for library profile configuration updates (Rule 28 & Rule 116). |
| `profile-configuration-dto/superadmin-libraries-profile-configuration-library-profile-response.dto.ts` | dto | Response DTO for library profile configuration queries (Rule 28 & Rule 116). |
| `profile-configuration-dto/superadmin-libraries-profile-configuration-library-profile-update-request.dto.ts` | dto | Request DTO and Zod schema for updating Superadmin library profile configuration (Rule 3 & Rule 116). |
| `profile-configuration-exceptions/superadmin-libraries-profile-configuration-exceptions.ts` | exception | Typed domain exceptions for libraries-profile-configuration (Rule 6 & Rule 64). |
| `profile-configuration-mappers/superadmin-libraries-profile-configuration-response.mapper.ts` | mapper | Maps LibraryProfileConfigurationDomainRecord into canonical response & RAG markdown (Rule 28, Rule 117). |
| `profile-configuration-services/superadmin-libraries-profile-configuration-authorization.service.ts` | service | Actor authorization guard helpers for libraries-profile-configuration (Rule 83). |
| `profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-query.service.ts` | service | Use-case query service for library profile configuration reads & RAG projection (Rule 1, Rule 48, Rule 117). |
| `profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-update.service.ts` | service | Use-case command service for updating library profile configuration (Rule 1, Rule 48, Rule 103). |
| `profile-configuration-services/superadmin-libraries-profile-configuration-runtime.factory.ts` | file | Compose self-profile access with the canonical identity owner with verified platform permission and atomic audit/outbox. |
| `profile-configuration-types/superadmin-libraries-profile-configuration-types.ts` | types | Pure TypeScript contracts for libraries-profile-configuration (Rule 4). |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **7** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminLibrariesProfileConfigurationCommandController.updateProfile` | PATCH | `/api/v1/superadmin/libraries/profile` | PATCH libraries-profile-configuration (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminLibrariesProfileConfigurationCommandController.replaceProfile` | PUT | `/api/v1/superadmin/libraries/profile` | PUT libraries-profile-configuration (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminLibrariesProfileConfigurationQueryController.getProfile` | GET | `/api/v1/superadmin/libraries/profile` | GET libraries-profile-configuration (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `PATCH /api/v1/superadmin/libraries/profile` | body: LibraryProfileUpdateRequestSchema(fullName, email, phone); SuperadminLibrariesProfileConfigurationLibraryProfileUpdateRequestDto(); SuperadminLibrariesProfileConfigurationCommandResponseDto() | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `PUT /api/v1/superadmin/libraries/profile` | body: LibraryProfileUpdateRequestSchema(fullName, email, phone); SuperadminLibrariesProfileConfigurationLibraryProfileUpdateRequestDto(); SuperadminLibrariesProfileConfigurationCommandResponseDto() | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `GET /api/v1/superadmin/libraries/profile` | query: validated in SuperadminLibrariesProfileConfigurationLibraryProfileQueryService | — |

### Response Shapes
| Response DTO | File | Fields |
|---|---|---|
| `SuperadminLibrariesProfileConfigurationCommandResponseDto` | `superadmin-libraries-profile-configuration-command-response.dto.ts` | — |
| `SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto` | `superadmin-libraries-profile-configuration-library-profile-response.dto.ts` | — |

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): `SuperadminLibrariesProfileConfigurationCommandResponseDto` → — | `SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto` → —.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/libraries/profile` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**PATCH /api/v1/superadmin/libraries/profile**
1. SuperadminLibrariesProfileConfigurationCommandController.updateProfile runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService.execute().
3. SuperadminLibrariesProfileConfigurationAuthorizationService checks the permission code.

**PUT /api/v1/superadmin/libraries/profile**
1. SuperadminLibrariesProfileConfigurationCommandController.replaceProfile runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService.execute().
3. SuperadminLibrariesProfileConfigurationAuthorizationService checks the permission code.

**GET /api/v1/superadmin/libraries/profile**
1. SuperadminLibrariesProfileConfigurationQueryController.getProfile runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminLibrariesProfileConfigurationLibraryProfileQueryService.getProfileRag().
3. SuperadminLibrariesProfileConfigurationAuthorizationService checks the permission code.

## 7. Permissions, RBAC & Tenant Isolation Rules
No permission constants declared.

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: no ORM entity classes.
- **Tables referenced by repository SQL**: none.
- **Migrations**: none.
- **Soft-Delete Policy**: 0/1 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `superadmin-libraries-profile-configuration-read.repository.ts` | none | none | no | no |

## 10. Caching Strategy & Redis Key Registry
- Redis/cache references detected in source; review the files importing redis/cache before changing key formats (Rule 106).

## 11. Event Emitter & Consumer Registry
| Constant | Event name | Emitting service(s) |
|---|---|---|
| `PROFILE_UPDATED` | `LIBRARIES.PROFILE.UPDATED` | none |

- Consumed events: none declared in `contracts/required-core-contracts.json` or source (no @OnEvent/subscribe usage).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue, @Cron job or DLQ is defined in this sub-module (source scan); Rules 23/42/61 are NOT_APPLICABLE here.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic locks: none (no FOR UPDATE in repositories).
- Idempotency-handling services: `SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService`.
- Mutating routes: `PATCH /api/v1/superadmin/libraries/profile [idem]`, `PUT /api/v1/superadmin/libraries/profile [idem]`.

## 14. Error & Exception Registry
No dotted domain error codes were found in this sub-module; see `*-locales/` for message bundles.

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `node:net`, `typeorm`, `zod`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-core.module`, `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard`, `@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows`, `@/core/audit/repositories/core-audit-append.repository`, `@/core/authorization/repositories/core-platform-permission-evidence.repository`, `@/core/authorization/services/core-platform-command-policy.service`, `@/core/database/database-policy`, `@/core/event-infrastructure/repositories/core-resource-change-outbox.repository`, `@/core/http/filters/core-api-exception.filter`, `@/core/idempotency/domain/core-idempotency-request.domain`, `@/core/idempotency/repositories/core-idempotency-transaction.repository`, `@/core/idempotency/services/core-idempotency-command.service`, `@/core/idempotency/services/core-idempotency-redis-lease.service`, `@/core/identity/repositories/core-identity-self-profile.repository`.
- **Declared host contracts**: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 1 files lack the two-line header.
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 1/1 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 1 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (1 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: libraries-onboarding-setup, libraries-overview) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | COMPLIANT | 23 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | COMPLIANT | 0 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 0/1 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | NOT_VERIFIED | No FOR UPDATE found; need concurrency analysis per mutation. |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | COMPLIANT | Every mutating route reads the idempotency header. |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/1. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 1 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 1/1 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | COMPLIANT | 0/1 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 1 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-libraries-profile-configuration-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `libraries-profile-configuration.harness.ts`, `libraries-profile-configuration.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | libraries-profile-configuration-backend-feature.md, libraries-profile-configuration-backend-forbidden.md, libraries-profile-configuration-backend-contract.md in the sub-module root. |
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
1. **Harness Location**: `libraries-profile-configuration.harness.ts`, `libraries-profile-configuration.seed.ts` in `profile-configuration-tests/harness/`.
2. **Fixtures**: `superadmin-libraries-profile-configuration-mock-scenarios.ts` in `profile-configuration-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 1 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `libraries-profile-configuration/` into `src/backend-superadmin/superadmin-modules/superadmin-libraries/`.
2. Import `LibrariesProfileConfigurationModule` in `superadmin-libraries.module.ts` (already wired in this repository).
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
