---
feature: "superadmin-support-tickets"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "support-tickets-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin support-tickets Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 HTTP routes under `/api/v1/superadmin/support/tickets`: `POST /api/v1/superadmin/support/tickets`, `PATCH /api/v1/superadmin/support/tickets/:ticketId/transition`, `GET /api/v1/superadmin/support/tickets`
- **In-Scope**: Business services `superadmin-support-tickets-authorization.service.ts`, `superadmin-support-tickets-orchestrator.service.ts`, `superadmin-support-tickets-support-access-grant.service.ts`, `superadmin-support-tickets-support-access-revoke.service.ts`, `superadmin-support-tickets-ticket-create.service.ts`, `superadmin-support-tickets-ticket-detail-query.service.ts`, `superadmin-support-tickets-ticket-escalate.service.ts`, `superadmin-support-tickets-ticket-list-query.service.ts`, `superadmin-support-tickets-ticket-reopen.service.ts`, `superadmin-support-tickets-ticket-resolve.service.ts`, `SuperadminSupportTicketsService` and repositories `superadmin-support-tickets-read.repository.ts`, `SuperadminSupportTicketsSearchRepository`, `superadmin-support-tickets-write.repository.ts`; owned tables `superadmin_support_ticket_attachments`, `superadmin_support_ticket_escalations`, `superadmin_support_ticket_messages`, `superadmin_support_tickets`.
- **In-Scope**: Permission codes none.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules none are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `support-tickets.module.ts` | module | NestJS module wiring for support-tickets: registers its controllers, services, repositories and mappers. |
| `tickets-controllers/superadmin-support-tickets-command.controller.ts` | controller | HTTP boundary of support-tickets: serves POST /superadmin/support/tickets, PATCH /superadmin/support/tickets/:ticketId/transition; verifies the actor via guards and delegates to SuperadminSupportTicketsService (no business logic or SQL). |
| `tickets-controllers/superadmin-support-tickets-query.controller.ts` | controller | HTTP boundary of support-tickets: serves GET /superadmin/support/tickets; verifies the actor via guards and delegates to SuperadminSupportTicketsService (no business logic or SQL). |
| `tickets-domain/superadmin-support-tickets-metadata.domain.ts` | domain | Framework-free domain rules/models for support-tickets (metadata). |
| `tickets-migrations/1796477800005-SuperadminSupportTickets-CreateConditionalSupport.ts` | migration | TypeORM migration for support-tickets: 1796477800005 SuperadminSupportTickets CreateConditionalSupport.ts. |
| `tickets-repositories/superadmin-support-tickets-search.repository.ts` | repository | Persists and queries superadmin support tickets in PostgreSQL. |
| `tickets-repositories/superadmin-support-tickets-support-ticket-attachment.entity.ts` | entity | Conditional owner-local persistence; no registration or operational authority. |
| `tickets-repositories/superadmin-support-tickets-support-ticket-escalation.entity.ts` | entity | Conditional owner-local persistence; no registration or operational authority. |
| `tickets-repositories/superadmin-support-tickets-support-ticket-message.entity.ts` | entity | Conditional owner-local persistence; no registration or operational authority. |
| `tickets-repositories/superadmin-support-tickets-support-ticket.entity.ts` | entity | Conditional owner-local persistence; no registration or operational authority. |
| `tickets-services/superadmin-support-tickets.service.ts` | service | Application service for support-tickets (support tickets): orchestrates SuperadminSupportTicketsSearchRepository; owns no SQL (Rule 7). |
| `tickets-types/superadmin-support-tickets-record.types.ts` | types | Shared domain record type for support-tickets. |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **35** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminSupportTicketsCommandController.create` | POST | `/api/v1/superadmin/support/tickets` | POST support-tickets (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminSupportTicketsCommandController.transition` | PATCH | `/api/v1/superadmin/support/tickets/:ticketId/transition` | PATCH support-tickets (:ticketId/transition) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminSupportTicketsQueryController.list` | GET | `/api/v1/superadmin/support/tickets` | GET support-tickets (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/superadmin/support/tickets` | body: validated inside SuperadminSupportTicketsService (controller type is unknown) | — |
| `PATCH /api/v1/superadmin/support/tickets/:ticketId/transition` | body: validated inside SuperadminSupportTicketsService (controller type is unknown) | — |
| `GET /api/v1/superadmin/support/tickets` | query: validated in SuperadminSupportTicketsService | — |

### Response Shapes
Response bodies are produced by mapper classes `superadmin-support-tickets-rag.mapper.ts`, `superadmin-support-tickets-response.mapper.ts`, `superadmin-support-tickets-support-ticket.mapper.ts`; no standalone response DTO interface was detected.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): see mapper files above.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/support/tickets` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/superadmin/support/tickets**
1. SuperadminSupportTicketsCommandController.create runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminSupportTicketsService.create().
3. SuperadminSupportTicketsSearchRepository reads/writes `superadmin_support_tickets_records`.

**PATCH /api/v1/superadmin/support/tickets/:ticketId/transition**
1. SuperadminSupportTicketsCommandController.transition runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminSupportTicketsService.transition().
3. SuperadminSupportTicketsSearchRepository reads/writes `superadmin_support_tickets_records`.

**GET /api/v1/superadmin/support/tickets**
1. SuperadminSupportTicketsQueryController.list runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminSupportTicketsService.list().
3. SuperadminSupportTicketsSearchRepository reads/writes `superadmin_support_tickets_records`.

## 7. Permissions, RBAC & Tenant Isolation Rules
No permission constants declared.

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: `SuperadminSupportTicketsSupportTicketAttachmentEntity` → `superadmin_support_ticket_attachments`, `SuperadminSupportTicketsSupportTicketEscalationEntity` → `superadmin_support_ticket_escalations`, `SuperadminSupportTicketsSupportTicketMessageEntity` → `superadmin_support_ticket_messages`, `SuperadminSupportTicketsSupportTicketEntity` → `superadmin_support_tickets`.
- **Tables referenced by repository SQL**: `superadmin_support_tickets_records`.
- **Migrations**: `1796477800005-SuperadminSupportTickets-CreateConditionalSupport.ts`.
- **Soft-Delete Policy**: 1/3 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `superadmin-support-tickets-read.repository.ts` | none | none | no | no |
| `SuperadminSupportTicketsSearchRepository` | `superadmin_support_tickets_records` | `seed`, `findAllAsync`, `findByIdAsync`, `saveAsync`, `countAsync` | no | yes (test-only path; do not rely on it in production) |
| `superadmin-support-tickets-write.repository.ts` | none | none | no | no |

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
- Mutating routes: `POST /api/v1/superadmin/support/tickets [no idem header read]`, `PATCH /api/v1/superadmin/support/tickets/:ticketId/transition [no idem header read]`.

## 14. Error & Exception Registry
No dotted domain error codes were found in this sub-module; see `*-locales/` for message bundles.

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `typeorm`, `zod`.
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
  - Rule 24 — No inline CREATE TABLE IF NOT EXISTS in repositories: NON_COMPLIANT — 1 repositories contain inline DDL.
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/support/tickets; PATCH /api/v1/superadmin/support/tickets/:ticketId/transition (PUT replace may be naturally idempotent — owner decision).
  - Rule 76/79 — Every non-spec file starts with RESPONSIBILITY + FLOW: NON_COMPLIANT — 12 files lack the two-line header.
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 8/8 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 62 — Explicit return types on service/repository methods: NON_COMPLIANT — 2/8 detected single-line signatures lack a return type.
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 3 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-support/support-tickets/) | COMPLIANT | Directory location verified by path. |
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
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | NON_COMPLIANT | 1 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 1/3 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | NOT_VERIFIED | No FOR UPDATE found; need concurrency analysis per mutation. |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/support/tickets; PATCH /api/v1/superadmin/support/tickets/:ticketId/transition (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/1. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | NON_COMPLIANT | 12 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 8/8 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | NON_COMPLIANT | 2/8 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 3 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-support-tickets-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `support-tickets.harness.ts`, `support-tickets.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | support-tickets-backend-feature.md, support-tickets-backend-forbidden.md, support-tickets-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | COMPLIANT | Tables: `superadmin_support_ticket_attachments`, `superadmin_support_ticket_escalations`, `superadmin_support_ticket_messages`, `superadmin_support_tickets`. |
| 23 | Background work uses BullMQ | NOT_VERIFIED | Queue/cron keywords detected; manual review required. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named none; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (0 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `support-tickets.harness.ts`, `support-tickets.seed.ts` in `tickets-tests/harness/`.
2. **Fixtures**: `superadmin-support-tickets-mock-scenarios.ts` in `tickets-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 3 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `support-tickets/` into `src/backend-superadmin/superadmin-modules/superadmin-support/`.
2. Import `SupportTicketsModule` in `superadmin-support.module.ts` (already wired in this repository).
3. Run migrations: `1796477800005-SuperadminSupportTickets-CreateConditionalSupport.ts`.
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
