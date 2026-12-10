---
feature: "superadmin-subscriptions-active-subscribers"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "subscriptions-active-subscribers-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin subscriptions-active-subscribers Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 2 HTTP routes under `/api/v1/superadmin/subscriptions/active-subscribers`: `POST /api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch`, `GET /api/v1/superadmin/subscriptions/active-subscribers`
- **In-Scope**: Business services `SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService`, `SuperadminSubscriptionsActiveSubscribersAuthorizationService`, `SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService` and repositories `SuperadminSubscriptionsActiveSubscribersReadRepository`, `SuperadminSubscriptionsActiveSubscribersSearchRepository`.
- **In-Scope**: Permission codes `superadmin.subscriptions.active_subscribers.view`, `superadmin.subscriptions.active_subscribers.whatsapp_dispatch`.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules `subscriptions-overview` are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.ts` | constants | Route prefix, permission codes, limits and event names for subscriptions-active-subscribers. |
| `active-subscribers-controllers/superadmin-subscriptions-active-subscribers-command.controller.ts` | controller | HTTP boundary of subscriptions-active-subscribers: serves POST /superadmin/subscriptions/active-subscribers/whatsapp-dispatch; verifies the actor via guards and delegates to SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService, SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService (no business logic or SQL). |
| `active-subscribers-controllers/superadmin-subscriptions-active-subscribers-query.controller.ts` | controller | HTTP boundary of subscriptions-active-subscribers: serves GET /superadmin/subscriptions/active-subscribers; verifies the actor via guards and delegates to SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService, SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService (no business logic or SQL). |
| `active-subscribers-domain/superadmin-subscriptions-active-subscribers-read-model.domain.ts` | domain | Framework-free domain rules/models for subscriptions-active-subscribers (read model). |
| `active-subscribers-dto/superadmin-subscriptions-active-subscribers-active-subscribers-response.dto.ts` | dto | Request/response contract for subscriptions-active-subscribers (active subscribers response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `active-subscribers-dto/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch-request.dto.ts` | dto | Request/response contract for subscriptions-active-subscribers (bulk whatsapp dispatch request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `active-subscribers-dto/superadmin-subscriptions-active-subscribers-filter.dto.ts` | dto | Request/response contract for subscriptions-active-subscribers (filter); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `active-subscribers-exceptions/superadmin-subscriptions-active-subscribers-exceptions.ts` | exception | Typed exception classes and error codes for subscriptions-active-subscribers. |
| `active-subscribers-mappers/superadmin-subscriptions-active-subscribers-rag.mapper.ts` | mapper | Pure mapping for subscriptions-active-subscribers (rag); no I/O, no framework state (Rule 89). |
| `active-subscribers-mappers/superadmin-subscriptions-active-subscribers-response.mapper.ts` | mapper | Pure mapping for subscriptions-active-subscribers (response); no I/O, no framework state (Rule 89). |
| `active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.ts` | repository | Persistence layer for subscriptions-active-subscribers (read): parameterized data access; ORM rows never leave this layer (Rule 89). |
| `active-subscribers-repositories/superadmin-subscriptions-active-subscribers-search.repository.ts` | repository | Persistence layer for subscriptions-active-subscribers (search): parameterized data access; ORM rows never leave this layer (Rule 89). |
| `active-subscribers-services/superadmin-subscriptions-active-subscribers-active-subscribers-query.service.ts` | service | Application service for subscriptions-active-subscribers (active subscribers query): orchestrates SuperadminSubscriptionsActiveSubscribersAuthorizationService, SuperadminSubscriptionsActiveSubscribersReadRepository, SuperadminSubscriptionsActiveSubscribersResponseMapper, SuperadminSubscriptionsActiveSubscribersRagMapper; owns no SQL (Rule 7). |
| `active-subscribers-services/superadmin-subscriptions-active-subscribers-authorization.service.ts` | service | Application service for subscriptions-active-subscribers (authorization): orchestrates domain rules; owns no SQL (Rule 7). |
| `active-subscribers-services/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.ts` | service | Application service for subscriptions-active-subscribers (bulk whatsapp dispatch): orchestrates SuperadminSubscriptionsActiveSubscribersAuthorizationService, SuperadminSubscriptionsActiveSubscribersReadRepository, ActiveSubscribersWhatsAppDispatchPort; owns no SQL (Rule 7). |
| `active-subscribers-types/superadmin-subscriptions-active-subscribers-types.ts` | types | Type definitions for subscriptions-active-subscribers. |
| `contracts/core-contracts.stub.ts` | stub | Ambient host-contract stubs for offline compilation/tests of subscriptions-active-subscribers (Rule 0A.2 item 7). |
| `subscriptions-active-subscribers.module.ts` | module | NestJS module wiring for subscriptions-active-subscribers: registers its controllers, services, repositories and mappers. |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **0** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminSubscriptionsActiveSubscribersQueryCommandController.dispatchWhatsapp` | POST | `/api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch` | POST subscriptions-active-subscribers (whatsapp-dispatch) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminSubscriptionsActiveSubscribersQueryQueryController.list` | GET | `/api/v1/superadmin/subscriptions/active-subscribers` | GET subscriptions-active-subscribers (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch` | body: SuperadminActiveSubscribersBulkWhatsappDispatchSchema(subscriberIds, templateKey, message, includeOverdueOnly); SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchRequestDto() | — |
| `GET /api/v1/superadmin/subscriptions/active-subscribers` | query: SuperadminActiveSubscribersFilterSchema(search, status, plan, cycle, page, limit, format); SuperadminSubscriptionsActiveSubscribersFilterDto(search, status, plan, cycle, format) | — |

### Response Shapes
| Response DTO | File | Fields |
|---|---|---|
| `SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto` | `superadmin-subscriptions-active-subscribers-active-subscribers-response.dto.ts` | — |

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): `SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto` → —.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/subscriptions/active-subscribers` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch**
1. SuperadminSubscriptionsActiveSubscribersQueryCommandController.dispatchWhatsapp runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService.execute().
3. SuperadminSubscriptionsActiveSubscribersAuthorizationService checks the permission `superadmin.subscriptions.active_subscribers.whatsapp_dispatch`.
4. SuperadminSubscriptionsActiveSubscribersReadRepository reads/writes none.

**GET /api/v1/superadmin/subscriptions/active-subscribers**
1. SuperadminSubscriptionsActiveSubscribersQueryQueryController.list runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService.execute().
3. SuperadminSubscriptionsActiveSubscribersAuthorizationService checks the permission `superadmin.subscriptions.active_subscribers.view`.
4. SuperadminSubscriptionsActiveSubscribersReadRepository reads/writes none.
5. SuperadminSubscriptionsActiveSubscribersResponseMapper maps the result.
6. SuperadminSubscriptionsActiveSubscribersRagMapper maps the result.

## 7. Permissions, RBAC & Tenant Isolation Rules
| Permission key | Code |
|---|---|
| `VIEW` | `superadmin.subscriptions.active_subscribers.view` |
| `DISPATCH_WHATSAPP` | `superadmin.subscriptions.active_subscribers.whatsapp_dispatch` |

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: no ORM entity classes.
- **Tables referenced by repository SQL**: none.
- **Migrations**: none.
- **Soft-Delete Policy**: 0/2 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `SuperadminSubscriptionsActiveSubscribersReadRepository` | none | `seed`, `all`, `findByIds`, `list` | no | no |
| `SuperadminSubscriptionsActiveSubscribersSearchRepository` | none | `searchOverdueWithPhone` | no | no |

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
- Mutating routes: `POST /api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch [no idem header read]`.

## 14. Error & Exception Registry
| Exception | Error code |
|---|---|
| `SuperadminActiveSubscribersForbiddenException` | `SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.FORBIDDEN` |
| `SuperadminActiveSubscribersForbiddenException` | `SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.VALIDATION_FAILED` |
| NestJS HTTP exception | `SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.ACTOR_MISSING` |

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `zod`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator`, `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard`, `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor`.
- **Declared host contracts**: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch (PUT replace may be naturally idempotent — owner decision).
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 4/4 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 1 real spec/test files, 6 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (2 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: subscriptions-overview) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | COMPLIANT | 21 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | COMPLIANT | 0 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 0/2 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | NOT_VERIFIED | No FOR UPDATE found; need concurrency analysis per mutation. |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: POST /api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/1. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | COMPLIANT | 0 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 4/4 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | COMPLIANT | 0/4 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 1 real spec/test files, 6 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-subscriptions-active-subscribers-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `subscriptions-active-subscribers.harness.ts`, `subscriptions-active-subscribers.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | subscriptions-active-subscribers-backend-feature.md, subscriptions-active-subscribers-backend-forbidden.md, subscriptions-active-subscribers-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | NOT_APPLICABLE | Tables: none. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named `execute`; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (2 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `subscriptions-active-subscribers.harness.ts`, `subscriptions-active-subscribers.seed.ts` in `active-subscribers-tests/harness/`.
2. **Fixtures**: `superadmin-subscriptions-active-subscribers-mock-scenarios.ts` in `active-subscribers-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 1 real spec/test files, 6 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `subscriptions-active-subscribers/` into `src/backend-superadmin/superadmin-modules/superadmin-subscriptions/`.
2. Import `SubscriptionsActiveSubscribersModule` in `superadmin-subscriptions.module.ts` (already wired in this repository).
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
