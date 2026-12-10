# superadmin-subscriptions / subscriptions-overview — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-subscriptions` | Sub-module: `subscriptions-overview`

## 2. Business Purpose & Scope
- Manages superadmin operations for `subscriptions-overview` within `superadmin-subscriptions` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/superadmin/subscriptions-overview` (superadmin-subscriptions-overview-command.controller.ts)
- `PATCH /api/v1/superadmin/subscriptions-overview/:subscriptionId` (superadmin-subscriptions-overview-command.controller.ts)
- `POST /api/v1/superadmin/subscriptions-overview/actions` (superadmin-subscriptions-overview-command.controller.ts)
- `GET /api/v1/superadmin/subscriptions-overview` (superadmin-subscriptions-overview-query.controller.ts)
- `GET /api/v1/superadmin/subscriptions-overview/summary` (superadmin-subscriptions-overview-query.controller.ts)
- `GET /api/v1/superadmin/subscriptions-overview/:subscriptionId` (superadmin-subscriptions-overview-query.controller.ts)
- `GET /api/v1/superadmin/subscriptions-overview/:subscriptionId/history` (superadmin-subscriptions-overview-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (8): `superadmin-subscriptions-overview-command-response.dto.ts`, `superadmin-subscriptions-overview-filter.dto.ts`, `superadmin-subscriptions-overview-subscription-action-request.dto.ts`, `superadmin-subscriptions-overview-subscription-create-request.dto.ts`, `superadmin-subscriptions-overview-subscription-history-request.dto.ts`, `superadmin-subscriptions-overview-subscription-list-response.dto.ts`, `superadmin-subscriptions-overview-subscription-summary-response.dto.ts`, `superadmin-subscriptions-overview-subscription-update-request.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-subscriptions-overview-command.controller.ts`, `superadmin-subscriptions-overview-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-subscriptions-overview-authorization.service.ts`, `superadmin-subscriptions-overview-orchestrator.service.ts`, `superadmin-subscriptions-overview-subscription-action.service.ts`, `superadmin-subscriptions-overview-subscription-create.service.ts`, `superadmin-subscriptions-overview-subscription-history.service.ts`, `superadmin-subscriptions-overview-subscription-list-query.service.ts`, `superadmin-subscriptions-overview-subscription-summary-query.service.ts`, `superadmin-subscriptions-overview-subscription-update.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-subscriptions-overview-plan-reference.repository.ts`, `superadmin-subscriptions-overview-read.repository.ts`, `superadmin-subscriptions-overview-search.repository.ts`, `superadmin-subscriptions-overview-transaction.repository.ts`, `superadmin-subscriptions-overview-write.repository.ts`

## 10. Entities & Schema Ownership
- `superadmin-subscriptions-overview-subscription.entity.ts`

## 11. Migrations & DDL Strategy
- Schema changes are tracked via module migrations; soft-delete columns (`deleted_at`) are preserved on mutable tables.

## 12. Tenant & Platform Scoping (`libraryId`)
- Platform-wide operations enforce superadmin scope; tenant-scoped queries bind `libraryId`.

## 13. Idempotency & Concurrency Control
- State-changing `POST`/`PUT`/`PATCH` endpoints require `Idempotency-Key` header via `SuperadminIdempotencyInterceptor`.

## 14. Pagination, Filtering & Sorting
- List endpoints use bounded `page` / `limit` pagination and UTC ISO-8601 timestamps.

## 15. Error Handling & i18n Keys
- Errors map to NestJS HTTP exceptions with i18n bundles in `*-locales/{en,hi}`.

## 16. Security Controls & Sanitization
- Zero `process.env` in module files, zero raw SQL in services, strict `Zod`/`DTO` input validation.

## 17. External Adapters & Resilience
- External storage/network integrations are isolated in `*-adapters` with explicit timeouts.

## 18. Events, Queues & Side Effects
- Asynchronous side effects are decoupled from synchronous HTTP transactions.

## 19. Audit Logging & Observability
- Critical mutations emit structured audit records without PII leakage.

## 20. Localization (`en` & `hi`)
- Error and status message bundles maintained in `en` and `hi` locale files.

## 21. Testing & Verification Matrix
- Unit, harness, and fixture tests reside under `*-tests/{unit,harness,fixtures}`.

## 22. AI Repair Scope & Contracts Budget
- Governed by `AI_REPAIR_SCOPE.md` and `contracts/` (<= 7 contract files).
