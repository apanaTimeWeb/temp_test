# superadmin-backup / backup-operations — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-backup` | Sub-module: `backup-operations`

## 2. Business Purpose & Scope
- Manages superadmin operations for `backup-operations` within `superadmin-backup` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/superadmin/backup-operations` (superadmin-backup-operations-command.controller.ts)
- `POST /api/v1/superadmin/backup-operations/schedules` (superadmin-backup-operations-command.controller.ts)
- `PATCH /api/v1/superadmin/backup-operations/schedules/:id` (superadmin-backup-operations-command.controller.ts)
- `PATCH /api/v1/superadmin/backup-operations/schedules/:id/toggle` (superadmin-backup-operations-command.controller.ts)
- `POST /api/v1/superadmin/backup-operations/full-platform-backup` (superadmin-backup-operations-command.controller.ts)
- `GET /api/v1/superadmin/backup-operations` (superadmin-backup-operations-query.controller.ts)
- `GET /api/v1/superadmin/backup-operations/schedules` (superadmin-backup-operations-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (7): `superadmin-backup-operations-backup-schedules-response.dto.ts`, `superadmin-backup-operations-command-response.dto.ts`, `superadmin-backup-operations-filter.dto.ts`, `superadmin-backup-operations-full-platform-backup-request.dto.ts`, `superadmin-backup-operations-schedule-create-request.dto.ts`, `superadmin-backup-operations-schedule-toggle-request.dto.ts`, `superadmin-backup-operations-schedule-update-request.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-backup-operations-command.controller.ts`, `superadmin-backup-operations-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-backup-operations-authorization.service.ts`, `superadmin-backup-operations-backup-schedules-query.service.ts`, `superadmin-backup-operations-execution-authorization.service.ts`, `superadmin-backup-operations-full-platform-backup.service.ts`, `superadmin-backup-operations-orchestrator.service.ts`, `superadmin-backup-operations-schedule-create.service.ts`, `superadmin-backup-operations-schedule-toggle.service.ts`, `superadmin-backup-operations-schedule-update.service.ts`, `superadmin-backup-operations.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-backup-operations-read.repository.ts`, `superadmin-backup-operations-search.repository.ts`, `superadmin-backup-operations-store.repository.ts`, `superadmin-backup-operations-tenant-snapshot-read.repository.ts`, `superadmin-backup-operations-write.repository.ts`

## 10. Entities & Schema Ownership
- `superadmin-backup-operations-backup-execution.entity.ts`, `superadmin-backup-operations-backup-schedule.entity.ts`, `superadmin-backup-operations-backup-snapshot.entity.ts`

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
