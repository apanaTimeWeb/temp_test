# superadmin-subscriptions / subscriptions-active-subscribers — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-subscriptions` | Sub-module: `subscriptions-active-subscribers`

## 2. Business Purpose & Scope
- Manages superadmin operations for `subscriptions-active-subscribers` within `superadmin-subscriptions` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/superadmin/subscriptions-active-subscribers/whatsapp-dispatch` (superadmin-subscriptions-active-subscribers-command.controller.ts)
- `GET /api/v1/superadmin/subscriptions-active-subscribers` (superadmin-subscriptions-active-subscribers-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (3): `superadmin-subscriptions-active-subscribers-active-subscribers-response.dto.ts`, `superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch-request.dto.ts`, `superadmin-subscriptions-active-subscribers-filter.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-subscriptions-active-subscribers-command.controller.ts`, `superadmin-subscriptions-active-subscribers-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-subscriptions-active-subscribers-active-subscribers-query.service.ts`, `superadmin-subscriptions-active-subscribers-authorization.service.ts`, `superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-subscriptions-active-subscribers-read.repository.ts`, `superadmin-subscriptions-active-subscribers-search.repository.ts`

## 10. Entities & Schema Ownership
- None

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
