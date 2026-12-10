---
feature: "superadmin-subscriptions-overview"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "subscriptions-overview-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin subscriptions-overview Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 7 HTTP routes under `/api/v1/superadmin/subscriptions/overview`: `POST /api/v1/superadmin/subscriptions/overview`, `PATCH /api/v1/superadmin/subscriptions/overview/:subscriptionId`, `POST /api/v1/superadmin/subscriptions/overview/actions`, `GET /api/v1/superadmin/subscriptions/overview`, `GET /api/v1/superadmin/subscriptions/overview/summary`, `GET /api/v1/superadmin/subscriptions/overview/:subscriptionId`, `GET /api/v1/superadmin/subscriptions/overview/:subscriptionId/history`
- **In-Scope**: Business services `SuperadminSubscriptionsOverviewAuthorizationService`, `SuperadminSubscriptionsOverviewOrchestratorService`, `SuperadminSubscriptionsOverviewSubscriptionActionService`, `SuperadminSubscriptionsOverviewSubscriptionCreateService`, `SuperadminSubscriptionsOverviewSubscriptionHistoryService`, `SuperadminSubscriptionsOverviewSubscriptionListQueryService`, `SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService`, `SuperadminSubscriptionsOverviewSubscriptionUpdateService` and repositories `SuperadminSubscriptionsOverviewPlanReferenceRepository`, `SuperadminSubscriptionsOverviewReadRepository`, `SuperadminSubscriptionsOverviewSearchRepository`, `superadmin-subscriptions-overview-transaction.repository.ts`, `SuperadminSubscriptionsOverviewWriteRepository`; owned tables `superadmin_saas_subscriptions`.
- **In-Scope**: Permission codes `superadmin.subscriptions.overview.view`, `superadmin.subscriptions.overview.detail`, `superadmin.subscriptions.overview.create`, `superadmin.subscriptions.overview.update`, `superadmin.subscriptions.overview.action`, `superadmin.subscriptions.overview.history`.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules `subscriptions-active-subscribers` are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `contracts/core-contracts.stub.ts` | stub | Ambient host-contract stubs for offline compilation/tests of subscriptions-overview (Rule 0A.2 item 7). |
| `overview-constants/superadmin-subscriptions-overview-constants.ts` | constants | Route prefix, permission codes, limits and event names for subscriptions-overview. |
| `overview-constants/superadmin-subscriptions-overview-events.constants.ts` | constants | Route prefix, permission codes, limits and event names for subscriptions-overview. |
| `overview-controllers/superadmin-subscriptions-overview-command.controller.ts` | controller | HTTP boundary of subscriptions-overview: serves POST /superadmin/subscriptions/overview, PATCH /superadmin/subscriptions/overview/:subscriptionId, POST /superadmin/subscriptions/overview/actions; verifies the actor via guards and delegates to SuperadminSubscriptionsOverviewSubscriptionCreateService, SuperadminSubscriptionsOverviewSubscriptionUpdateService, SuperadminSubscriptionsOverviewSubscriptionActionService (no business logic or SQL). |
| `overview-controllers/superadmin-subscriptions-overview-query.controller.ts` | controller | HTTP boundary of subscriptions-overview: serves GET /superadmin/subscriptions/overview, GET /superadmin/subscriptions/overview/summary, GET /superadmin/subscriptions/overview/:subscriptionId, GET /superadmin/subscriptions/overview/:subscriptionId/history; verifies the actor via guards and delegates to SuperadminSubscriptionsOverviewSubscriptionListQueryService, SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService, SuperadminSubscriptionsOverviewSubscriptionHistoryService (no business logic or SQL). |
| `overview-domain/superadmin-subscriptions-overview-read-model.domain.ts` | domain | Framework-free domain rules/models for subscriptions-overview (read model). |
| `overview-domain/superadmin-subscriptions-overview-subscription.domain.ts` | domain | Validate owner-local subscription snapshots and draft inputs without inventing lifecycle policy. |
| `overview-dto/superadmin-subscriptions-overview-command-response.dto.ts` | dto | Request/response contract for subscriptions-overview (command response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-subscriptions-overview-filter.dto.ts` | dto | Request/response contract for subscriptions-overview (filter); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-subscriptions-overview-subscription-action-request.dto.ts` | dto | Request/response contract for subscriptions-overview (subscription action request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-subscriptions-overview-subscription-create-request.dto.ts` | dto | Request/response contract for subscriptions-overview (subscription create request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-subscriptions-overview-subscription-history-request.dto.ts` | dto | Request/response contract for subscriptions-overview (subscription history request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-subscriptions-overview-subscription-list-response.dto.ts` | dto | Request/response contract for subscriptions-overview (subscription list response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-subscriptions-overview-subscription-summary-response.dto.ts` | dto | Request/response contract for subscriptions-overview (subscription summary response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-dto/superadmin-subscriptions-overview-subscription-update-request.dto.ts` | dto | Request/response contract for subscriptions-overview (subscription update request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `overview-exceptions/superadmin-subscriptions-overview-exceptions.ts` | exception | Typed exception classes and error codes for subscriptions-overview. |
| `overview-mappers/superadmin-subscriptions-overview-rag.mapper.ts` | mapper | Pure mapping for subscriptions-overview (rag); no I/O, no framework state (Rule 89). |
| `overview-mappers/superadmin-subscriptions-overview-response.mapper.ts` | mapper | Pure mapping for subscriptions-overview (response); no I/O, no framework state (Rule 89). |
| `overview-mappers/superadmin-subscriptions-overview-subscription.mapper.ts` | mapper | Pure mapping for subscriptions-overview (subscription); no I/O, no framework state (Rule 89). |
| `overview-migrations/1796476200003-SuperadminSubscriptionsOverview-CreateSubscriptions.ts` | migration | Additive MASTER_DB migration; explicit stream and transaction only. |
| `overview-migrations/1796476400001-SuperadminSubscriptionsOverview-AddInvoiceReferenceKey.ts` | migration | Additive transactional MASTER_DB migration; no production invocation. |
| `overview-migrations/1796479600008-SuperadminSubscriptionsOverview-AddLifecycleAndIndexes.ts` | migration | ADDITIVE / guarded reversible MASTER_DB migration adding lifecycle metadata and query indexes to superadmin_saas_subscriptions. |
| `overview-repositories/superadmin-subscriptions-overview-plan-reference.repository.ts` | repository | Owner-local authoritative reference evidence for Plans metadata lifecycle. |
| `overview-repositories/superadmin-subscriptions-overview-read.repository.ts` | repository | Library-scoped internal subscription reads with fixed SQL and consistent numbered pagination. |
| `overview-repositories/superadmin-subscriptions-overview-search.repository.ts` | repository | Persistence layer for subscriptions-overview (search): parameterized data access on superadmin_subscriptions_overview_records, superadmin_subscriptions_overview_history; ORM rows never leave this layer (Rule 89). |
| `overview-repositories/superadmin-subscriptions-overview-subscription.entity.ts` | entity | Authoritative superadmin_saas_subscriptions MASTER_DB persistence; no public API. |
| `overview-repositories/superadmin-subscriptions-overview-transaction.repository.ts` | repository | Assert MASTER_DB identity and transaction isolation for subscription owner SQL. |
| `overview-repositories/superadmin-subscriptions-overview-write.repository.ts` | repository | Persist only unactivated subscription drafts using authoritative plan price and revision locks. |
| `overview-services/superadmin-subscriptions-overview-authorization.service.ts` | service | Application service for subscriptions-overview (authorization): orchestrates domain rules; owns no SQL (Rule 7). |
| `overview-services/superadmin-subscriptions-overview-orchestrator.service.ts` | service | Application service for subscriptions-overview (orchestrator): orchestrates SuperadminSubscriptionsOverviewSubscriptionListQueryService, SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService, SuperadminSubscriptionsOverviewSubscriptionCreateService, SuperadminSubscriptionsOverviewSubscriptionUpdateService, SuperadminSubscriptionsOverviewSubscriptionActionService, SuperadminSubscriptionsOverviewSubscriptionHistoryService; owns no SQL (Rule 7). |
| `overview-services/superadmin-subscriptions-overview-runtime.factory.ts` | file | Compose library-scoped draft commands and reads with verified platform permission and atomic audit/outbox. |
| `overview-services/superadmin-subscriptions-overview-subscription-action.service.ts` | service | Application service for subscriptions-overview (subscription action): orchestrates SuperadminSubscriptionsOverviewAuthorizationService, SuperadminSubscriptionsOverviewSearchRepository, SuperadminSubscriptionsOverviewResponseMapper, CoreIdempotencyPort, CoreAuditPort, CoreOutboxPort; owns no SQL (Rule 7). |
| `overview-services/superadmin-subscriptions-overview-subscription-create.service.ts` | service | Application service for subscriptions-overview (subscription create): orchestrates SuperadminSubscriptionsOverviewAuthorizationService, SuperadminSubscriptionsOverviewSearchRepository, SuperadminSubscriptionsOverviewResponseMapper, CoreIdempotencyPort, CoreAuditPort, CoreOutboxPort; owns no SQL (Rule 7). |
| `overview-services/superadmin-subscriptions-overview-subscription-history.service.ts` | service | Application service for subscriptions-overview (subscription history): orchestrates SuperadminSubscriptionsOverviewAuthorizationService, SuperadminSubscriptionsOverviewSearchRepository; owns no SQL (Rule 7). |
| `overview-services/superadmin-subscriptions-overview-subscription-list-query.service.ts` | service | Application service for subscriptions-overview (subscription list query): orchestrates SuperadminSubscriptionsOverviewAuthorizationService, SuperadminSubscriptionsOverviewSearchRepository, SuperadminSubscriptionsOverviewResponseMapper, SuperadminSubscriptionsOverviewRagMapper; owns no SQL (Rule 7). |
| `overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.ts` | service | Application service for subscriptions-overview (subscription summary query): orchestrates SuperadminSubscriptionsOverviewAuthorizationService, SuperadminSubscriptionsOverviewSearchRepository, SuperadminSubscriptionsOverviewResponseMapper; owns no SQL (Rule 7). |
| `overview-services/superadmin-subscriptions-overview-subscription-update.service.ts` | service | Application service for subscriptions-overview (subscription update): orchestrates SuperadminSubscriptionsOverviewAuthorizationService, SuperadminSubscriptionsOverviewSearchRepository, SuperadminSubscriptionsOverviewResponseMapper, CoreIdempotencyPort, CoreAuditPort, CoreOutboxPort; owns no SQL (Rule 7). |
| `overview-types/superadmin-subscriptions-overview-types.ts` | types | Type definitions for subscriptions-overview. |
| `subscriptions-overview.module.ts` | module | NestJS module wiring for subscriptions-overview: registers its controllers, services, repositories and mappers. |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **0** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminSubscriptionsOverviewCommandController.create` | POST | `/api/v1/superadmin/subscriptions/overview` | POST subscriptions-overview (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminSubscriptionsOverviewCommandController.update` | PATCH | `/api/v1/superadmin/subscriptions/overview/:subscriptionId` | PATCH subscriptions-overview (:subscriptionId) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminSubscriptionsOverviewCommandController.applyAction` | POST | `/api/v1/superadmin/subscriptions/overview/actions` | POST subscriptions-overview (actions) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminSubscriptionsOverviewQueryController.list` | GET | `/api/v1/superadmin/subscriptions/overview` | GET subscriptions-overview (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminSubscriptionsOverviewQueryController.summary` | GET | `/api/v1/superadmin/subscriptions/overview/summary` | GET subscriptions-overview (summary) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminSubscriptionsOverviewQueryController.detail` | GET | `/api/v1/superadmin/subscriptions/overview/:subscriptionId` | GET subscriptions-overview (:subscriptionId) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminSubscriptionsOverviewQueryController.history` | GET | `/api/v1/superadmin/subscriptions/overview/:subscriptionId/history` | GET subscriptions-overview (:subscriptionId/history) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/superadmin/subscriptions/overview` | body: SuperadminSubscriptionsOverviewCreateRequestSchema(tenant, email, plan, cycle, customPrice, branchesCount, isTrial, couponCode, libraryId, planId, startsAt, expiresAt); SuperadminSubscriptionsOverviewSubscriptionCreateRequestDto(couponCode, libraryId, planId, startsAt, expiresAt); SuperadminSubscriptionsOverviewCommandResponseDto() | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `PATCH /api/v1/superadmin/subscriptions/overview/:subscriptionId` | body: SuperadminSubscriptionsOverviewUpdateRequestSchema(plan, cycle, mrr, gracePeriodDays, autoRenewal, discountPercent, branchesCount, expectedRevision); SuperadminSubscriptionsOverviewSubscriptionUpdateRequestDto(plan, cycle, mrr, gracePeriodDays, autoRenewal, discountPercent, branchesCount, expectedRevision); SuperadminSubscriptionsOverviewCommandResponseDto() | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `POST /api/v1/superadmin/subscriptions/overview/actions` | body: SuperadminSubscriptionsOverviewActionRequestSchema(subscriptionId, plan, cycle, mrr, status, gracePeriodDays, autoRenewal, discountPercent, reason); SuperadminSubscriptionsOverviewSubscriptionActionRequestDto(discountPercent, reason); SuperadminSubscriptionsOverviewCommandResponseDto() | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `GET /api/v1/superadmin/subscriptions/overview` | query: SuperadminSubscriptionsOverviewFilterSchema(search, status, cycle, plan, page, limit, format); SuperadminSubscriptionsOverviewFilterDto(search, status, cycle, plan, format) | — |
| `GET /api/v1/superadmin/subscriptions/overview/summary` | path/none | — |
| `GET /api/v1/superadmin/subscriptions/overview/:subscriptionId` | path/none | — |
| `GET /api/v1/superadmin/subscriptions/overview/:subscriptionId/history` | query: SuperadminSubscriptionsOverviewHistoryRequestSchema(subscriptionId, limit); SuperadminSubscriptionsOverviewSubscriptionHistoryRequestDto() | — |

### Response Shapes
| Response DTO | File | Fields |
|---|---|---|
| `SuperadminSubscriptionsOverviewCommandResponseDto` | `superadmin-subscriptions-overview-command-response.dto.ts` | — |
| `SuperadminSubscriptionsOverviewSubscriptionListResponseDto` | `superadmin-subscriptions-overview-subscription-list-response.dto.ts` | — |
| `SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto` | `superadmin-subscriptions-overview-subscription-summary-response.dto.ts` | — |

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): `SuperadminSubscriptionsOverviewCommandResponseDto` → — | `SuperadminSubscriptionsOverviewSubscriptionListResponseDto` → — | `SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto` → —.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/subscriptions/overview`, `GET /api/v1/superadmin/subscriptions/overview/:subscriptionId/history` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/superadmin/subscriptions/overview**
1. SuperadminSubscriptionsOverviewCommandController.create runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminSubscriptionsOverviewSubscriptionCreateService.execute().
3. SuperadminSubscriptionsOverviewAuthorizationService checks the permission `superadmin.subscriptions.overview.create`.
4. SuperadminSubscriptionsOverviewSearchRepository reads/writes `superadmin_subscriptions_overview_records`, `superadmin_subscriptions_overview_history`.
5. SuperadminSubscriptionsOverviewResponseMapper maps the result.
6. CoreIdempotencyPort de-duplicates by Idempotency-Key.
7. CoreAuditPort records an audit entry.
8. CoreOutboxPort publishes `SUBSCRIPTIONS.SUBSCRIPTION.CREATED`.

**PATCH /api/v1/superadmin/subscriptions/overview/:subscriptionId**
1. SuperadminSubscriptionsOverviewCommandController.update runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminSubscriptionsOverviewSubscriptionUpdateService.execute().
3. SuperadminSubscriptionsOverviewAuthorizationService checks the permission `superadmin.subscriptions.overview.update`.
4. SuperadminSubscriptionsOverviewSearchRepository reads/writes `superadmin_subscriptions_overview_records`, `superadmin_subscriptions_overview_history`.
5. SuperadminSubscriptionsOverviewResponseMapper maps the result.
6. CoreIdempotencyPort de-duplicates by Idempotency-Key.
7. CoreAuditPort records an audit entry.
8. CoreOutboxPort publishes `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED`.

**POST /api/v1/superadmin/subscriptions/overview/actions**
1. SuperadminSubscriptionsOverviewCommandController.applyAction runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminSubscriptionsOverviewSubscriptionActionService.execute().
3. SuperadminSubscriptionsOverviewAuthorizationService checks the permission `superadmin.subscriptions.overview.action`.
4. SuperadminSubscriptionsOverviewSearchRepository reads/writes `superadmin_subscriptions_overview_records`, `superadmin_subscriptions_overview_history`.
5. SuperadminSubscriptionsOverviewResponseMapper maps the result.
6. CoreIdempotencyPort de-duplicates by Idempotency-Key.
7. CoreAuditPort records an audit entry.
8. CoreOutboxPort publishes `SUBSCRIPTIONS.SUBSCRIPTION.SUSPENDED`, `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED`, `SUBSCRIPTIONS.SUBSCRIPTION.ACTION_APPLIED`.

**GET /api/v1/superadmin/subscriptions/overview**
1. SuperadminSubscriptionsOverviewQueryController.list runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminSubscriptionsOverviewSubscriptionListQueryService.execute().
3. SuperadminSubscriptionsOverviewAuthorizationService checks the permission `superadmin.subscriptions.overview.view`, `superadmin.subscriptions.overview.detail`.
4. SuperadminSubscriptionsOverviewSearchRepository reads/writes `superadmin_subscriptions_overview_records`, `superadmin_subscriptions_overview_history`.
5. SuperadminSubscriptionsOverviewResponseMapper maps the result.
6. SuperadminSubscriptionsOverviewRagMapper maps the result.

**GET /api/v1/superadmin/subscriptions/overview/summary**
1. SuperadminSubscriptionsOverviewQueryController.summary runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService.execute().
3. SuperadminSubscriptionsOverviewAuthorizationService checks the permission `superadmin.subscriptions.overview.view`.
4. SuperadminSubscriptionsOverviewSearchRepository reads/writes `superadmin_subscriptions_overview_records`, `superadmin_subscriptions_overview_history`.
5. SuperadminSubscriptionsOverviewResponseMapper maps the result.

**GET /api/v1/superadmin/subscriptions/overview/:subscriptionId**
1. SuperadminSubscriptionsOverviewQueryController.detail runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminSubscriptionsOverviewSubscriptionListQueryService.findDetail().
3. SuperadminSubscriptionsOverviewAuthorizationService checks the permission `superadmin.subscriptions.overview.view`, `superadmin.subscriptions.overview.detail`.
4. SuperadminSubscriptionsOverviewSearchRepository reads/writes `superadmin_subscriptions_overview_records`, `superadmin_subscriptions_overview_history`.
5. SuperadminSubscriptionsOverviewResponseMapper maps the result.
6. SuperadminSubscriptionsOverviewRagMapper maps the result.

**GET /api/v1/superadmin/subscriptions/overview/:subscriptionId/history**
1. SuperadminSubscriptionsOverviewQueryController.history runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminSubscriptionsOverviewSubscriptionHistoryService.execute().
3. SuperadminSubscriptionsOverviewAuthorizationService checks the permission `superadmin.subscriptions.overview.history`.
4. SuperadminSubscriptionsOverviewSearchRepository reads/writes `superadmin_subscriptions_overview_records`, `superadmin_subscriptions_overview_history`.

## 7. Permissions, RBAC & Tenant Isolation Rules
| Permission key | Code |
|---|---|
| `VIEW` | `superadmin.subscriptions.overview.view` |
| `DETAIL` | `superadmin.subscriptions.overview.detail` |
| `CREATE` | `superadmin.subscriptions.overview.create` |
| `UPDATE` | `superadmin.subscriptions.overview.update` |
| `ACTION` | `superadmin.subscriptions.overview.action` |
| `HISTORY` | `superadmin.subscriptions.overview.history` |

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: `SuperadminSubscriptionsOverviewSubscriptionEntity` → `superadmin_saas_subscriptions`.
- **Tables referenced by repository SQL**: `superadmin_saas_subscriptions`, `libraries`, `superadmin_saas_plans`, `superadmin_subscriptions_overview_records`, `superadmin_subscriptions_overview_history`, `changed`.
- **Migrations**: `1796476200003-SuperadminSubscriptionsOverview-CreateSubscriptions.ts`, `1796476400001-SuperadminSubscriptionsOverview-AddInvoiceReferenceKey.ts`, `1796479600008-SuperadminSubscriptionsOverview-AddLifecycleAndIndexes.ts`.
- **Soft-Delete Policy**: 3/5 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `SuperadminSubscriptionsOverviewPlanReferenceRepository` | `superadmin_saas_subscriptions` | `invariant`, `invariant`, `invariant`, `invariant`, `invariant` | yes | no |
| `SuperadminSubscriptionsOverviewReadRepository` | `superadmin_saas_subscriptions`, `libraries`, `superadmin_saas_plans` | `invariant`, `invariant`, `invariant` | no | no |
| `SuperadminSubscriptionsOverviewSearchRepository` | `superadmin_subscriptions_overview_records`, `superadmin_subscriptions_overview_history` | `seed`, `save`, `appendHistory`, `all`, `allAsync`, `list`, `findById`, `listHistory` | no | yes (test-only path; do not rely on it in production) |
| `superadmin-subscriptions-overview-transaction.repository.ts` | none | none | no | no |
| `SuperadminSubscriptionsOverviewWriteRepository` | `superadmin_saas_plans`, `libraries`, `superadmin_saas_subscriptions`, `changed` | `invariant` | yes | no |

## 10. Caching Strategy & Redis Key Registry
- Redis/cache references detected in source; review the files importing redis/cache before changing key formats (Rule 106).

## 11. Event Emitter & Consumer Registry
| Constant | Event name | Emitting service(s) |
|---|---|---|
| `SUBSCRIPTION_CREATED` | `SUBSCRIPTIONS.SUBSCRIPTION.CREATED` | `SuperadminSubscriptionsOverviewSubscriptionCreateService` |
| `SUBSCRIPTION_UPDATED` | `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED` | `SuperadminSubscriptionsOverviewSubscriptionUpdateService` |
| `SUBSCRIPTION_ACTION_APPLIED` | `SUBSCRIPTIONS.SUBSCRIPTION.ACTION_APPLIED` | `SuperadminSubscriptionsOverviewSubscriptionActionService` |
| `SUBSCRIPTION_RENEWED` | `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED` | none |
| `SUBSCRIPTION_SUSPENDED` | `SUBSCRIPTIONS.SUBSCRIPTION.SUSPENDED` | `SuperadminSubscriptionsOverviewSubscriptionActionService` |
| `SUBSCRIPTION_CANCELLED` | `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED` | `SuperadminSubscriptionsOverviewSubscriptionActionService` |

- Consumed events: none declared in `contracts/required-core-contracts.json` or source (no @OnEvent/subscribe usage).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue, @Cron job or DLQ is defined in this sub-module (source scan); Rules 23/42/61 are NOT_APPLICABLE here.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic locks: `SuperadminSubscriptionsOverviewPlanReferenceRepository`, `SuperadminSubscriptionsOverviewWriteRepository` use FOR UPDATE (Rule 41).
- Idempotency-handling services: `SuperadminSubscriptionsOverviewOrchestratorService`, `SuperadminSubscriptionsOverviewSubscriptionActionService`, `SuperadminSubscriptionsOverviewSubscriptionCreateService`, `SuperadminSubscriptionsOverviewSubscriptionUpdateService`.
- Mutating routes: `POST /api/v1/superadmin/subscriptions/overview [idem]`, `PATCH /api/v1/superadmin/subscriptions/overview/:subscriptionId [idem]`, `POST /api/v1/superadmin/subscriptions/overview/actions [idem]`.

## 14. Error & Exception Registry
| Exception | Error code |
|---|---|
| `SuperadminSubscriptionsOverviewForbiddenException` | `SUBSCRIPTIONS.OVERVIEW.FORBIDDEN` |
| `SuperadminSubscriptionsOverviewForbiddenException` | `SUBSCRIPTIONS.OVERVIEW.VALIDATION_FAILED` |
| `SuperadminSubscriptionsOverviewForbiddenException` | `SUBSCRIPTIONS.OVERVIEW.CONFLICT` |
| NestJS HTTP exception | `SUBSCRIPTIONS.OVERVIEW.ACTOR_MISSING` |
| NestJS HTTP exception | `SUBSCRIPTIONS.OVERVIEW.ID_REQUIRED` |

## 15. Security, PII & Audit Logging Requirements
- Audit logging: mutating services depend on an audit port (`SuperadminSubscriptionsOverviewSubscriptionActionService`, `SuperadminSubscriptionsOverviewSubscriptionCreateService`, `SuperadminSubscriptionsOverviewSubscriptionUpdateService`).
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `node:net`, `typeorm`, `zod`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator`, `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard`, `@/core/audit/repositories/core-audit-append.repository`, `@/core/authorization/repositories/core-platform-permission-evidence.repository`, `@/core/authorization/services/core-platform-command-policy.service`, `@/core/database/database-policy`, `@/core/entities/base-master.entity`, `@/core/event-infrastructure/repositories/core-resource-change-outbox.repository`, `@/core/idempotency/domain/core-idempotency-request.domain`, `@/core/idempotency/repositories/core-idempotency-transaction.repository`, `@/core/idempotency/services/core-idempotency-command.service`, `@/core/idempotency/services/core-idempotency-redis-lease.service`.
- **Declared host contracts**: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 0I — Source-file count within Gate 3 bounds (3..25 non-spec .ts): NON_COMPLIANT — 42 non-spec .ts files (target 5-20; >25 is a mega-module).
  - Rule 24 — No inline CREATE TABLE IF NOT EXISTS in repositories: NON_COMPLIANT — 1 repositories contain inline DDL.
  - Rule 29 — Soft-delete filter referenced in repositories: PARTIALLY_COMPLIANT — 3/5 repositories reference deleted_at (tables without that column are not distinguishable by this scan).
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 12/12 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 62 — Explicit return types on service/repository methods: NON_COMPLIANT — 6/12 detected single-line signatures lack a return type.
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 1 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (5 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: subscriptions-active-subscribers) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | NON_COMPLIANT | 42 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | NON_COMPLIANT | 1 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | PARTIALLY_COMPLIANT | 3/5 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | COMPLIANT | FOR UPDATE present in SuperadminSubscriptionsOverviewPlanReferenceRepository, SuperadminSubscriptionsOverviewWriteRepository |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | COMPLIANT | Every mutating route reads the idempotency header. |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/4. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | COMPLIANT | 0 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 12/12 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | NON_COMPLIANT | 6/12 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 1 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-subscriptions-overview-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `subscriptions-overview.harness.ts`, `subscriptions-overview.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | subscriptions-overview-backend-feature.md, subscriptions-overview-backend-forbidden.md, subscriptions-overview-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | COMPLIANT | Tables: `superadmin_saas_subscriptions`. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named `execute`; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (5 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `subscriptions-overview.harness.ts`, `subscriptions-overview.seed.ts` in `overview-tests/harness/`.
2. **Fixtures**: `superadmin-subscriptions-overview-mock-scenarios.ts` in `overview-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 1 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `subscriptions-overview/` into `src/backend-superadmin/superadmin-modules/superadmin-subscriptions/`.
2. Import `SubscriptionsOverviewModule` in `superadmin-subscriptions.module.ts` (already wired in this repository).
3. Run migrations: `1796476200003-SuperadminSubscriptionsOverview-CreateSubscriptions.ts`, `1796476400001-SuperadminSubscriptionsOverview-AddInvoiceReferenceKey.ts`, `1796479600008-SuperadminSubscriptionsOverview-AddLifecycleAndIndexes.ts`.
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
