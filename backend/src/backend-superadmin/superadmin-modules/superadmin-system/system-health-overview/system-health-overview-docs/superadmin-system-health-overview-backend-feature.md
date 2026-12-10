# superadmin-system / system-health-overview — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-system` | Sub-module: `system-health-overview`

## 2. Business Purpose & Scope
- Manages superadmin operations for `system-health-overview` within `superadmin-system` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `GET /api/v1/superadmin/system-health-overview` (superadmin-system-health-overview.controller.ts)

## 5. Request DTOs & Validation
- DTOs (9): `superadmin-system-health-overview-database-health-response.dto.ts`, `superadmin-system-health-overview-diagnostic-execution-request.dto.ts`, `superadmin-system-health-overview-health-export-request.dto.ts`, `superadmin-system-health-overview-health-overview-response.dto.ts`, `superadmin-system-health-overview-queue-health-response.dto.ts`, `superadmin-system-health-overview-release-health-response.dto.ts`, `superadmin-system-health-overview-security-health-response.dto.ts`, `superadmin-system-health-overview-server-health-response.dto.ts`, `superadmin-system-health-overview-service-restart-request.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-system-health-overview-query.controller.ts`, `superadmin-system-health-overview.controller.ts`

## 8. Application Services Inventory
- `superadmin-system-health-overview-authorization.service.ts`, `superadmin-system-health-overview-database-health-query.service.ts`, `superadmin-system-health-overview-diagnostic-execution.service.ts`, `superadmin-system-health-overview-health-export.service.ts`, `superadmin-system-health-overview-health-overview-query.service.ts`, `superadmin-system-health-overview-queue-health-query.service.ts`, `superadmin-system-health-overview-release-health-query.service.ts`, `superadmin-system-health-overview-security-health-query.service.ts`, `superadmin-system-health-overview-server-health-query.service.ts`, `superadmin-system-health-overview-service-restart.service.ts`, `superadmin-system-health-overview.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-system-health-overview-analytics.repository.ts`, `superadmin-system-health-overview-read.repository.ts`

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
