# superadmin-branches / branches-overview — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-branches` | Sub-module: `branches-overview`

## 2. Business Purpose & Scope
- Manages superadmin operations for `branches-overview` within `superadmin-branches` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/superadmin/branches` (superadmin-branches-overview-command.controller.ts)
- `POST /api/v1/superadmin/branches/close` (superadmin-branches-overview-command.controller.ts)
- `POST /api/v1/superadmin/branches/transfer-manager` (superadmin-branches-overview-command.controller.ts)
- `GET /api/v1/superadmin/branches` (superadmin-branches-overview-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (20): `superadmin-branches-overview-activity-report-request.dto.ts`, `superadmin-branches-overview-admin-change-request.dto.ts`, `superadmin-branches-overview-branch-activate-request.dto.ts`, `superadmin-branches-overview-branch-close-request.dto.ts`, `superadmin-branches-overview-branch-create-request.dto.ts`, `superadmin-branches-overview-branch-deactivate-request.dto.ts`, `superadmin-branches-overview-branch-detail-response.dto.ts`, `superadmin-branches-overview-branch-directory-response.dto.ts`, `superadmin-branches-overview-branch-export-request.dto.ts`, `superadmin-branches-overview-branch-report-request.dto.ts`, `superadmin-branches-overview-branch-restore-request.dto.ts`, `superadmin-branches-overview-branch-status-request.dto.ts`, `superadmin-branches-overview-branch-suspend-request.dto.ts`, `superadmin-branches-overview-branch-update-request.dto.ts`, `superadmin-branches-overview-close-safety-request.dto.ts`, `superadmin-branches-overview-command-response.dto.ts`, `superadmin-branches-overview-filter.dto.ts`, `superadmin-branches-overview-library-lookup-response.dto.ts`, `superadmin-branches-overview-manager-transfer-request.dto.ts`, `superadmin-branches-overview-plan-change-request.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-branches-overview-command.controller.ts`, `superadmin-branches-overview-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-branches-overview-activity-report.service.ts`, `superadmin-branches-overview-admin-change.service.ts`, `superadmin-branches-overview-authorization.service.ts`, `superadmin-branches-overview-branch-activate.service.ts`, `superadmin-branches-overview-branch-close.service.ts`, `superadmin-branches-overview-branch-create.service.ts`, `superadmin-branches-overview-branch-deactivate.service.ts`, `superadmin-branches-overview-branch-detail-query.service.ts`, `superadmin-branches-overview-branch-directory-query.service.ts`, `superadmin-branches-overview-branch-export.service.ts`, `superadmin-branches-overview-branch-report.service.ts`, `superadmin-branches-overview-branch-restore.service.ts`, `superadmin-branches-overview-branch-status.service.ts`, `superadmin-branches-overview-branch-suspend.service.ts`, `superadmin-branches-overview-branch-update.service.ts`, `superadmin-branches-overview-close-safety.service.ts`, `superadmin-branches-overview-context-authority.service.ts`, `superadmin-branches-overview-directory-read.service.ts`, `superadmin-branches-overview-library-lookup-query.service.ts`, `superadmin-branches-overview-manager-transfer.service.ts`, `superadmin-branches-overview-orchestrator.service.ts`, `superadmin-branches-overview-plan-change.service.ts`, `superadmin-branches-overview-read-composition.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-branches-overview-conditional-write.repository.ts`, `superadmin-branches-overview-directory-read.repository.ts`, `superadmin-branches-overview-read.repository.ts`, `superadmin-branches-overview-runtime.repository.ts`, `superadmin-branches-overview-search.repository.ts`

## 10. Entities & Schema Ownership
- `superadmin-branches-overview-branch.entity.ts`, `superadmin-branches-overview-manager-assignment.entity.ts`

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
