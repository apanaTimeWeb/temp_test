# superadmin-usage / usage-overview — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-usage` | Sub-module: `usage-overview`

## 2. Business Purpose & Scope
- Manages superadmin operations for `usage-overview` within `superadmin-usage` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `GET /api/v1/superadmin/usage-overview` (superadmin-usage-overview-query.controller.ts)
- `GET /api/v1/superadmin/usage-overview/summary` (superadmin-usage-overview-query.controller.ts)
- `GET /api/v1/superadmin/usage-overview/libraries/:libraryId` (superadmin-usage-overview-query.controller.ts)
- `GET /api/v1/superadmin/usage-overview/:libraryId` (superadmin-usage-overview-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (4): `superadmin-usage-overview-filter.dto.ts`, `superadmin-usage-overview-library-usage-detail-response.dto.ts`, `superadmin-usage-overview-system-usage-summary-response.dto.ts`, `superadmin-usage-overview-usage-list-response.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-usage-overview-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-usage-overview-authorization.service.ts`, `superadmin-usage-overview-library-usage-detail-query.service.ts`, `superadmin-usage-overview-read.service.ts`, `superadmin-usage-overview-system-usage-summary-query.service.ts`, `superadmin-usage-overview-usage-list-query.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-usage-overview-analytics.repository.ts`, `superadmin-usage-overview-plan-limit-read.repository.ts`, `superadmin-usage-overview-read.repository.ts`, `superadmin-usage-overview-search.repository.ts`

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
