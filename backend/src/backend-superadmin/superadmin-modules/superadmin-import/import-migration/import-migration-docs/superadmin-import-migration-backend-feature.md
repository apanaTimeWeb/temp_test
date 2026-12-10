# superadmin-import / import-migration — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-import` | Sub-module: `import-migration`

## 2. Business Purpose & Scope
- Manages superadmin operations for `import-migration` within `superadmin-import` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/superadmin/import-migration` (superadmin-import-migration-command.controller.ts)
- `POST /api/v1/superadmin/import-migration/validate` (superadmin-import-migration-command.controller.ts)
- `POST /api/v1/superadmin/import-migration/commit` (superadmin-import-migration-command.controller.ts)
- `POST /api/v1/superadmin/import-migration/batches/:batchId/rollback` (superadmin-import-migration-command.controller.ts)
- `GET /api/v1/superadmin/import-migration` (superadmin-import-migration-query.controller.ts)
- `GET /api/v1/superadmin/import-migration/overview` (superadmin-import-migration-query.controller.ts)
- `GET /api/v1/superadmin/import-migration/batches` (superadmin-import-migration-query.controller.ts)
- `GET /api/v1/superadmin/import-migration/batches/errors.csv` (superadmin-import-migration-query.controller.ts)
- `GET /api/v1/superadmin/import-migration/batches/:batchId/errors.csv` (superadmin-import-migration-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (8): `superadmin-import-migration-batch-commit-request.dto.ts`, `superadmin-import-migration-batch-list-response.dto.ts`, `superadmin-import-migration-batch-rollback-request.dto.ts`, `superadmin-import-migration-command-response.dto.ts`, `superadmin-import-migration-error-csv-download-response.dto.ts`, `superadmin-import-migration-filter.dto.ts`, `superadmin-import-migration-import-overview-response.dto.ts`, `superadmin-import-migration-preflight-validation-request.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-import-migration-command.controller.ts`, `superadmin-import-migration-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-import-migration-authorization.service.ts`, `superadmin-import-migration-batch-commit.service.ts`, `superadmin-import-migration-batch-list-query.service.ts`, `superadmin-import-migration-batch-rollback.service.ts`, `superadmin-import-migration-error-csv-download-query.service.ts`, `superadmin-import-migration-execution-authorization.service.ts`, `superadmin-import-migration-import-overview-query.service.ts`, `superadmin-import-migration-orchestrator.service.ts`, `superadmin-import-migration-preflight-validation.service.ts`, `superadmin-import-migration.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-import-migration-read.repository.ts`, `superadmin-import-migration-search.repository.ts`, `superadmin-import-migration-store.repository.ts`, `superadmin-import-migration-tenant-batch-read.repository.ts`, `superadmin-import-migration-write.repository.ts`

## 10. Entities & Schema Ownership
- `superadmin-import-migration-import-batch.entity.ts`, `superadmin-import-migration-import-preflight.entity.ts`, `superadmin-import-migration-import-validation-issue.entity.ts`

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
