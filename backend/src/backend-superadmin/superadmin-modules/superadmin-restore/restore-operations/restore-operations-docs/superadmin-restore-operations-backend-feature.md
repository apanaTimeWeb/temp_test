# superadmin-restore / restore-operations — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-restore` | Sub-module: `restore-operations`

## 2. Business Purpose & Scope
- Manages superadmin operations for `restore-operations` within `superadmin-restore` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/superadmin/restore-operations` (superadmin-restore-operations-command.controller.ts)
- `POST /api/v1/superadmin/restore-operations/restore` (superadmin-restore-operations-command.controller.ts)
- `POST /api/v1/superadmin/restore-operations/sandbox-drill` (superadmin-restore-operations-command.controller.ts)
- `POST /api/v1/superadmin/restore-operations/snapshots/:id/verify-checksum` (superadmin-restore-operations-command.controller.ts)
- `GET /api/v1/superadmin/restore-operations` (superadmin-restore-operations-query.controller.ts)
- `GET /api/v1/superadmin/restore-operations/overview` (superadmin-restore-operations-query.controller.ts)
- `GET /api/v1/superadmin/restore-operations/snapshots` (superadmin-restore-operations-query.controller.ts)
- `GET /api/v1/superadmin/restore-operations/drills` (superadmin-restore-operations-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (8): `superadmin-restore-operations-backup-snapshots-response.dto.ts`, `superadmin-restore-operations-command-response.dto.ts`, `superadmin-restore-operations-drill-history-response.dto.ts`, `superadmin-restore-operations-filter.dto.ts`, `superadmin-restore-operations-restore-execute-request.dto.ts`, `superadmin-restore-operations-restore-overview-response.dto.ts`, `superadmin-restore-operations-sandbox-drill-request.dto.ts`, `superadmin-restore-operations-snapshot-checksum-verify-request.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-restore-operations-command.controller.ts`, `superadmin-restore-operations-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-restore-operations-authorization.service.ts`, `superadmin-restore-operations-backup-snapshots-query.service.ts`, `superadmin-restore-operations-drill-history-query.service.ts`, `superadmin-restore-operations-execution-authorization.service.ts`, `superadmin-restore-operations-orchestrator.service.ts`, `superadmin-restore-operations-restore-execute.service.ts`, `superadmin-restore-operations-restore-overview-query.service.ts`, `superadmin-restore-operations-sandbox-drill.service.ts`, `superadmin-restore-operations-snapshot-checksum-verify.service.ts`, `superadmin-restore-operations.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-restore-operations-read.repository.ts`, `superadmin-restore-operations-search.repository.ts`, `superadmin-restore-operations-store.repository.ts`, `superadmin-restore-operations-tenant-execution-read.repository.ts`, `superadmin-restore-operations-write.repository.ts`

## 10. Entities & Schema Ownership
- `superadmin-restore-operations-restore-drill.entity.ts`, `superadmin-restore-operations-restore-execution.entity.ts`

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
