# superadmin-export / export-management — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-export` | Sub-module: `export-management`

## 2. Business Purpose & Scope
- Manages superadmin operations for `export-management` within `superadmin-export` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/superadmin/export-management` (superadmin-export-management-command.controller.ts)
- `POST /api/v1/superadmin/export-management/trigger` (superadmin-export-management-command.controller.ts)
- `POST /api/v1/superadmin/export-management/jobs/:id/cancel` (superadmin-export-management-command.controller.ts)
- `GET /api/v1/superadmin/export-management` (superadmin-export-management-query.controller.ts)
- `GET /api/v1/superadmin/export-management/overview` (superadmin-export-management-query.controller.ts)
- `GET /api/v1/superadmin/export-management/jobs` (superadmin-export-management-query.controller.ts)
- `GET /api/v1/superadmin/export-management/tenants` (superadmin-export-management-query.controller.ts)
- `GET /api/v1/superadmin/export-management/branches` (superadmin-export-management-query.controller.ts)
- `GET /api/v1/superadmin/export-management/jobs/:id/download` (superadmin-export-management-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (9): `superadmin-export-management-archive-download-response.dto.ts`, `superadmin-export-management-branch-lookup-response.dto.ts`, `superadmin-export-management-command-response.dto.ts`, `superadmin-export-management-export-cancel-request.dto.ts`, `superadmin-export-management-export-jobs-response.dto.ts`, `superadmin-export-management-export-overview-response.dto.ts`, `superadmin-export-management-export-trigger-request.dto.ts`, `superadmin-export-management-filter.dto.ts`, `superadmin-export-management-tenant-lookup-response.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-export-management-command.controller.ts`, `superadmin-export-management-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-export-management-archive-download-query.service.ts`, `superadmin-export-management-authorization.service.ts`, `superadmin-export-management-branch-lookup-query.service.ts`, `superadmin-export-management-execution-authorization.service.ts`, `superadmin-export-management-export-cancel.service.ts`, `superadmin-export-management-export-jobs-query.service.ts`, `superadmin-export-management-export-overview-query.service.ts`, `superadmin-export-management-export-trigger.service.ts`, `superadmin-export-management-orchestrator.service.ts`, `superadmin-export-management-tenant-lookup-query.service.ts`, `superadmin-export-management.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-export-management-read.repository.ts`, `superadmin-export-management-search.repository.ts`, `superadmin-export-management-store.repository.ts`, `superadmin-export-management-write.repository.ts`

## 10. Entities & Schema Ownership
- `superadmin-export-management-export-job.entity.ts`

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
