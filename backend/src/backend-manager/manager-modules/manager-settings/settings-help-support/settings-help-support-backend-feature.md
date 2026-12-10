---
feature: "manager-settings-help-support"
owner_role: "manager"
module_version: "1.0.0"
api_contract_source: "settings-help-support-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Manager settings-help-support Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 5 HTTP routes under `/api/v1/manager/settings/help-support`: `POST /api/v1/manager/settings/help-support/tickets`, `GET /api/v1/manager/settings/help-support/tickets`, `GET /api/v1/manager/settings/help-support/tickets/:id`, `GET /api/v1/manager/settings/help-support/announcements`, `GET /api/v1/manager/settings/help-support/system-status`
- **In-Scope**: Business services `ManagerSettingsHelpSupportService` and repositories `ManagerSettingsHelpSupportRepository`.
- **In-Scope**: Permission codes none.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/manager-core concerns; sibling sub-modules `settings-branch-info`, `settings-security` are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `help-support-constants/manager-settings-help-support.constants.ts` | constants | Constants and error codes for manager help and support. |
| `help-support-controllers/manager-settings-help-support-command.controller.ts` | controller | Query & Command controllers for manager help and support (Rule 48). |
| `help-support-controllers/manager-settings-help-support-query.controller.ts` | controller | Query & Command controllers for manager help and support (Rule 48). |
| `help-support-domain/manager-settings-help-support.domain.ts` | domain | Domain contracts for manager help & support tickets, announcements, and system status. |
| `help-support-dto/manager-settings-help-support.dto.ts` | dto | Validated DTOs for manager help and support. |
| `help-support-exceptions/manager-settings-help-support.exceptions.ts` | exception | Typed exceptions for manager help and support. |
| `help-support-mappers/manager-settings-help-support-rag.mapper.ts` | mapper | AI/RAG structured projection mapper for manager-settings-help-support (Rule 117). |
| `help-support-mappers/manager-settings-help-support.mapper.ts` | mapper | Pure domain-persistence mapper for manager-settings-help-support (Rule 89). |
| `help-support-repositories/manager-settings-help-support.repository.ts` | repository | Parameterized SQL repository for manager support tickets and announcements (admin_support_tickets + admin_notices). |
| `help-support-services/manager-settings-help-support.service.ts` | service | Service orchestrating manager support tickets, announcements, and system status. |
| `settings-help-support.module.ts` | module | Autonomous sub-module NestJS registration for settings-help-support (Rule 0A.2). |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **1** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `ManagerSettingsHelpSupportCommandController.createTicket` | POST | `/api/v1/manager/settings/help-support/tickets` | — | JwtAuthGuard, RolesGuard | ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN |
| `ManagerSettingsHelpSupportQueryController.listTickets` | GET | `/api/v1/manager/settings/help-support/tickets` | — | JwtAuthGuard, RolesGuard | ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN |
| `ManagerSettingsHelpSupportQueryController.getTicketById` | GET | `/api/v1/manager/settings/help-support/tickets/:id` | — | JwtAuthGuard, RolesGuard | ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN |
| `ManagerSettingsHelpSupportQueryController.listAnnouncements` | GET | `/api/v1/manager/settings/help-support/announcements` | — | JwtAuthGuard, RolesGuard | ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN |
| `ManagerSettingsHelpSupportQueryController.getSystemStatus` | GET | `/api/v1/manager/settings/help-support/system-status` | — | JwtAuthGuard, RolesGuard | ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/manager/settings/help-support/tickets` | body: ManagerHelpSupportQueryDto(branchId, status); CreateManagerSupportTicketDto(priority) | — |
| `GET /api/v1/manager/settings/help-support/tickets` | query: ManagerHelpSupportQueryDto(branchId, status); CreateManagerSupportTicketDto(priority) | — |
| `GET /api/v1/manager/settings/help-support/tickets/:id` | path/none | — |
| `GET /api/v1/manager/settings/help-support/announcements` | query: ManagerHelpSupportQueryDto(branchId, status); CreateManagerSupportTicketDto(priority) | — |
| `GET /api/v1/manager/settings/help-support/system-status` | path/none | — |

### Response Shapes
Response bodies are produced by mapper classes `manager-settings-help-support-rag.mapper.ts`, `manager-settings-help-support.mapper.ts`; no standalone response DTO interface was detected.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): see mapper files above.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/manager/settings/help-support/tickets`, `GET /api/v1/manager/settings/help-support/announcements` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/manager/settings/help-support/tickets**
1. ManagerSettingsHelpSupportCommandController.createTicket runs guards (JwtAuthGuard, RolesGuard) and resolves the verified actor.
2. delegates to ManagerSettingsHelpSupportService.createTicket().
3. ManagerSettingsHelpSupportRepository reads/writes `admin_support_tickets`, `admin_notices`.

**GET /api/v1/manager/settings/help-support/tickets**
1. ManagerSettingsHelpSupportQueryController.listTickets runs guards (JwtAuthGuard, RolesGuard) and resolves the verified actor.
2. delegates to ManagerSettingsHelpSupportService.listTickets().
3. ManagerSettingsHelpSupportRepository reads/writes `admin_support_tickets`, `admin_notices`.

**GET /api/v1/manager/settings/help-support/tickets/:id**
1. ManagerSettingsHelpSupportQueryController.getTicketById runs guards (JwtAuthGuard, RolesGuard) and resolves the verified actor.
2. delegates to ManagerSettingsHelpSupportService.getTicketById().
3. ManagerSettingsHelpSupportRepository reads/writes `admin_support_tickets`, `admin_notices`.

**GET /api/v1/manager/settings/help-support/announcements**
1. ManagerSettingsHelpSupportQueryController.listAnnouncements runs guards (JwtAuthGuard, RolesGuard) and resolves the verified actor.
2. delegates to ManagerSettingsHelpSupportService.listAnnouncements().
3. ManagerSettingsHelpSupportRepository reads/writes `admin_support_tickets`, `admin_notices`.

**GET /api/v1/manager/settings/help-support/system-status**
1. ManagerSettingsHelpSupportQueryController.getSystemStatus runs guards (JwtAuthGuard, RolesGuard) and resolves the verified actor.
2. delegates to ManagerSettingsHelpSupportService.getSystemStatus().
3. ManagerSettingsHelpSupportRepository reads/writes `admin_support_tickets`, `admin_notices`.

## 7. Permissions, RBAC & Tenant Isolation Rules
No permission constants declared.

- Controller guards: `JwtAuthGuard, RolesGuard`; roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`.
- Tenant scope: platform-scoped (manager) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: no ORM entity classes.
- **Tables referenced by repository SQL**: `admin_support_tickets`, `admin_notices`.
- **Migrations**: none.
- **Soft-Delete Policy**: 1/1 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `ManagerSettingsHelpSupportRepository` | `admin_support_tickets`, `admin_notices` | `listTickets`, `getTicketById`, `createTicket`, `listAnnouncements` | no | no |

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
- Mutating routes: `POST /api/v1/manager/settings/help-support/tickets [no idem header read]`.

## 14. Error & Exception Registry
No dotted domain error codes were found in this sub-module; see `*-locales/` for message bundles.

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm`.
- **Core contracts imported**: `@/backend-manager/manager-core/manager-decorators/manager-roles.decorator`, `@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator`, `@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard`, `@/backend-manager/manager-core/manager-guards/manager-roles.guard`, `@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor`, `@/core/dto/pagination-query.dto`, `@/core/types/api-response.types`, `@/core/utils/pagination.utils`.
- **Declared host contracts**: none.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: POST /api/v1/manager/settings/help-support/tickets (PUT replace may be naturally idempotent — owner decision).
  - Rule 117 — RAG projection for query routes: PARTIALLY_COMPLIANT — rag mapper present: true; GET routes with rag/format handling: 0/4.
  - Rule 12/116 — Swagger @ApiTags + @ApiOperation on all routes: NON_COMPLIANT — Checked via decorator presence per controller/route.
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 1 files lack the two-line header.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-manager/manager-modules/manager-settings/settings-help-support/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: settings-branch-info, settings-security) | COMPLIANT | 0 sibling-path imports found by static scan. |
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
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: POST /api/v1/manager/settings/help-support/tickets (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | PARTIALLY_COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 0/4. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | NON_COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 1 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | COMPLIANT | 0/1 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | COMPLIANT | 0/1 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | COMPLIANT | 1 real spec/test files, 0 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `manager-settings-help-support-8states.fixture.ts`, `manager-settings-help-support-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `manager-settings-help-support.harness.ts`, `settings-help-support.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | settings-help-support-backend-feature.md, settings-help-support-backend-forbidden.md, settings-help-support-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 0 contracts declared. |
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
1. **Harness Location**: `manager-settings-help-support.harness.ts`, `settings-help-support.seed.ts` in `help-support-tests/harness/`.
2. **Fixtures**: `manager-settings-help-support-8states.fixture.ts`, `manager-settings-help-support-mock-scenarios.ts` in `help-support-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-manager/manager-modules/manager-settings/settings-help-support/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 1 real spec/test files, 0 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `settings-help-support/` into `src/backend-manager/manager-modules/manager-settings/`.
2. Import `SettingsHelpSupportModule` in `manager-settings.module.ts` (already wired in this repository).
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
