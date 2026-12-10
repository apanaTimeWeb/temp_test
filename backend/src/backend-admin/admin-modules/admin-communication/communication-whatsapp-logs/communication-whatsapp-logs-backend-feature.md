---
feature: "admin-communication-whatsapp-logs"
owner_role: "admin"
module_version: "1.0.0"
api_contract_source: "communication-whatsapp-logs-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Admin communication-whatsapp-logs Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 HTTP routes under `/api/v1/admin/communication/whatsapp/logs`: `POST /api/v1/admin/communication/whatsapp/logs`, `PATCH /api/v1/admin/communication/whatsapp/logs/:id/status`, `GET /api/v1/admin/communication/whatsapp/logs`
- **In-Scope**: Business services `AdminCommunicationWhatsappLogsService` and repositories `AdminCommunicationWhatsappLogsRepository`; owned tables `admin_whatsapp_logs`.
- **In-Scope**: Permission codes none.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/admin-core concerns; sibling sub-modules `communication-complaints`, `communication-notices`, `communication-notification-center`, `communication-whatsapp-templates` are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `communication-whatsapp-logs.module.ts` | module | NestJS module wiring for communication-whatsapp-logs: registers its controllers, services, repositories and mappers. |
| `whatsapp-logs-constants/admin-communication-whatsapp-logs.constants.ts` | constants | Constants, enums, events, and error codes for WhatsApp logs. |
| `whatsapp-logs-controllers/admin-communication-whatsapp-logs-command.controller.ts` | controller | Query & command controllers for WhatsApp delivery logs (Rule 48). |
| `whatsapp-logs-controllers/admin-communication-whatsapp-logs-query.controller.ts` | controller | Query & command controllers for WhatsApp delivery logs (Rule 48). |
| `whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.ts` | domain | Pure domain model for WhatsApp dispatch logs. |
| `whatsapp-logs-dto/admin-communication-whatsapp-logs.dto.ts` | dto | Validated DTOs with Swagger metadata for WhatsApp dispatch logs. |
| `whatsapp-logs-exceptions/admin-communication-whatsapp-logs.exceptions.ts` | exception | Typed exceptions for WhatsApp dispatch logs. |
| `whatsapp-logs-mappers/admin-communication-whatsapp-logs-rag.mapper.ts` | mapper | AI/RAG structured projection mapper for admin-communication-whatsapp-logs (Rule 117). |
| `whatsapp-logs-mappers/admin-communication-whatsapp-logs.mapper.ts` | mapper | Pure mapper transforming admin_whatsapp_logs rows to domain model. |
| `whatsapp-logs-repositories/admin-communication-whatsapp-logs-log.entity.ts` | entity | TENANT_DB entity for WhatsApp dispatch delivery logs. |
| `whatsapp-logs-repositories/admin-communication-whatsapp-logs.repository.ts` | repository | Parameterized SQL repository for admin_whatsapp_logs. |
| `whatsapp-logs-services/admin-communication-whatsapp-logs.service.ts` | service | Service orchestrating WhatsApp dispatch logs & status updates. |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **1** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `AdminCommunicationWhatsappLogsCommandController.createLog` | POST | `/api/v1/admin/communication/whatsapp/logs` | — | JwtAuthGuard, RolesGuard | AdminRole.ADMIN, AdminRole.LIBRARY_OWNER |
| `AdminCommunicationWhatsappLogsCommandController.updateStatus` | PATCH | `/api/v1/admin/communication/whatsapp/logs/:id/status` | — | JwtAuthGuard, RolesGuard | AdminRole.ADMIN, AdminRole.LIBRARY_OWNER |
| `AdminCommunicationWhatsappLogsQueryController.listLogs` | GET | `/api/v1/admin/communication/whatsapp/logs` | — | JwtAuthGuard, RolesGuard | AdminRole.ADMIN, AdminRole.LIBRARY_OWNER |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/admin/communication/whatsapp/logs` | body: AdminCommunicationWhatsappLogCreateDto(memberId, templateId, status, messageType, dispatchMode, messageContent, providerMessageId); AdminCommunicationWhatsappLogsListQueryDto() | — |
| `PATCH /api/v1/admin/communication/whatsapp/logs/:id/status` | body: AdminCommunicationWhatsappLogCreateDto(memberId, templateId, status, messageType, dispatchMode, messageContent, providerMessageId); AdminCommunicationWhatsappLogsListQueryDto() | — |
| `GET /api/v1/admin/communication/whatsapp/logs` | query: AdminCommunicationWhatsappLogCreateDto(memberId, templateId, status, messageType, dispatchMode, messageContent, providerMessageId); AdminCommunicationWhatsappLogsListQueryDto() | — |

### Response Shapes
Response bodies are produced by mapper classes `admin-communication-whatsapp-logs-rag.mapper.ts`, `admin-communication-whatsapp-logs.mapper.ts`; no standalone response DTO interface was detected.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): see mapper files above.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/admin/communication/whatsapp/logs` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/admin/communication/whatsapp/logs**
1. AdminCommunicationWhatsappLogsCommandController.createLog runs guards (JwtAuthGuard, RolesGuard) and resolves the verified actor.
2. delegates to AdminCommunicationWhatsappLogsService.createLog().
3. AdminCommunicationWhatsappLogsRepository reads/writes `admin_whatsapp_logs`, `branches`.

**PATCH /api/v1/admin/communication/whatsapp/logs/:id/status**
1. AdminCommunicationWhatsappLogsCommandController.updateStatus runs guards (JwtAuthGuard, RolesGuard) and resolves the verified actor.
2. delegates to AdminCommunicationWhatsappLogsService.updateStatus().
3. AdminCommunicationWhatsappLogsRepository reads/writes `admin_whatsapp_logs`, `branches`.

**GET /api/v1/admin/communication/whatsapp/logs**
1. AdminCommunicationWhatsappLogsQueryController.listLogs runs guards (JwtAuthGuard, RolesGuard) and resolves the verified actor.
2. delegates to AdminCommunicationWhatsappLogsService.listLogs().
3. AdminCommunicationWhatsappLogsRepository reads/writes `admin_whatsapp_logs`, `branches`.

## 7. Permissions, RBAC & Tenant Isolation Rules
No permission constants declared.

- Controller guards: `JwtAuthGuard, RolesGuard`; roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: platform-scoped (admin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: `AdminCommunicationWhatsappLogsLogEntity` → `admin_whatsapp_logs`.
- **Tables referenced by repository SQL**: `admin_whatsapp_logs`, `branches`.
- **Migrations**: none.
- **Soft-Delete Policy**: 1/1 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `AdminCommunicationWhatsappLogsRepository` | `admin_whatsapp_logs`, `branches` | `listLogs`, `createLog`, `updateStatus` | no | no |

## 10. Caching Strategy & Redis Key Registry
- No Redis/cache usage exists in this sub-module (verified by source scan), so there is no key registry or TTL to maintain; Rule 106 is NOT_APPLICABLE until caching is introduced.

## 11. Event Emitter & Consumer Registry
| Constant | Event name | Emitting service(s) |
|---|---|---|
| `DISPATCHED` | `admin.communication.whatsapp_log.dispatched` | none |
| `STATUS_UPDATED` | `admin.communication.whatsapp_log.status_updated` | none |

- Consumed events: none declared in `contracts/required-core-contracts.json` or source (no @OnEvent/subscribe usage).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue, @Cron job or DLQ is defined in this sub-module (source scan); Rules 23/42/61 are NOT_APPLICABLE here.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic locks: none (no FOR UPDATE in repositories).
- Idempotency-handling services: none.
- Mutating routes: `POST /api/v1/admin/communication/whatsapp/logs [no idem header read]`, `PATCH /api/v1/admin/communication/whatsapp/logs/:id/status [no idem header read]`.

## 14. Error & Exception Registry
No dotted domain error codes were found in this sub-module; see `*-locales/` for message bundles.

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm`.
- **Core contracts imported**: `@/backend-admin/admin-core/admin-decorators/admin-roles.decorator`, `@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator`, `@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard`, `@/backend-admin/admin-core/admin-guards/admin-roles.guard`, `@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor`, `@/backend-admin/admin-core/admin-utils/normalize-pg-rows`, `@/core/dto/pagination-query.dto`, `@/core/entities/base-branch-scoped.entity`, `@/core/types/api-response.types`, `@/core/utils/pagination.utils`.
- **Declared host contracts**: none.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: POST /api/v1/admin/communication/whatsapp/logs; PATCH /api/v1/admin/communication/whatsapp/logs/:id/status (PUT replace may be naturally idempotent — owner decision).
  - Rule 12/116 — Swagger @ApiTags + @ApiOperation on all routes: NON_COMPLIANT — Checked via decorator presence per controller/route.
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 1 files lack the two-line header.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: communication-complaints, communication-notices, communication-notification-center, communication-whatsapp-templates) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | COMPLIANT | 17 non-spec .ts files (target 5-20; >25 is a mega-module). |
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
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: POST /api/v1/admin/communication/whatsapp/logs; PATCH /api/v1/admin/communication/whatsapp/logs/:id/status (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 2/1. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | NON_COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 1 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | COMPLIANT | 0/1 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | COMPLIANT | 0/1 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | COMPLIANT | 1 real spec/test files, 0 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `admin-communication-whatsapp-logs-8states.fixture.ts`, `admin-communication-whatsapp-logs-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `admin-communication-whatsapp-logs.harness.ts`, `communication-whatsapp-logs.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | communication-whatsapp-logs-backend-feature.md, communication-whatsapp-logs-backend-forbidden.md, communication-whatsapp-logs-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 0 contracts declared. |
| 60/66 | Table names plural snake_case | COMPLIANT | Tables: `admin_whatsapp_logs`. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named none; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `admin-communication-whatsapp-logs.harness.ts`, `communication-whatsapp-logs.seed.ts` in `whatsapp-logs-tests/harness/`.
2. **Fixtures**: `admin-communication-whatsapp-logs-8states.fixture.ts`, `admin-communication-whatsapp-logs-mock-scenarios.ts` in `whatsapp-logs-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 1 real spec/test files, 0 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `communication-whatsapp-logs/` into `src/backend-admin/admin-modules/admin-communication/`.
2. Import `CommunicationWhatsappLogsModule` in `admin-communication.module.ts` (already wired in this repository).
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
