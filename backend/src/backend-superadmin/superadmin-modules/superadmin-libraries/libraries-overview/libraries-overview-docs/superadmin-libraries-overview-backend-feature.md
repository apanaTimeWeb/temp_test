# superadmin-libraries / libraries-overview — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-libraries` | Sub-module: `libraries-overview`

## 2. Business Purpose & Scope
- Manages superadmin operations for `libraries-overview` within `superadmin-libraries` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/superadmin/libraries/directory` (superadmin-libraries-overview-command.controller.ts)
- `PUT /api/v1/superadmin/libraries/directory/:id` (superadmin-libraries-overview-command.controller.ts)
- `PUT /api/v1/superadmin/libraries/directory/:id/status` (superadmin-libraries-overview-command.controller.ts)
- `PUT /api/v1/superadmin/libraries/directory/:id/settings` (superadmin-libraries-overview-command.controller.ts)
- `GET /api/v1/superadmin/libraries-overview/plans` (superadmin-libraries-overview-query.controller.ts)
- `GET /api/v1/superadmin/libraries-overview/:libraryId/organization` (superadmin-libraries-overview-query.controller.ts)
- `GET /api/v1/superadmin/libraries-overview` (superadmin-libraries-overview-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (11): `superadmin-libraries-overview-account-create-request.dto.ts`, `superadmin-libraries-overview-branch-add-request.dto.ts`, `superadmin-libraries-overview-branch-manager-assignment-request.dto.ts`, `superadmin-libraries-overview-command-response.dto.ts`, `superadmin-libraries-overview-filter.dto.ts`, `superadmin-libraries-overview-impersonation-request.dto.ts`, `superadmin-libraries-overview-library-create-request.dto.ts`, `superadmin-libraries-overview-library-detail-response.dto.ts`, `superadmin-libraries-overview-library-directory-response.dto.ts`, `superadmin-libraries-overview-library-update-request.dto.ts`, `superadmin-libraries-overview-manager-module-update-request.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-libraries-overview-command.controller.ts`, `superadmin-libraries-overview-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-libraries-overview-account-create.service.ts`, `superadmin-libraries-overview-authorization.service.ts`, `superadmin-libraries-overview-branch-add.service.ts`, `superadmin-libraries-overview-branch-manager-assignment.service.ts`, `superadmin-libraries-overview-impersonation.service.ts`, `superadmin-libraries-overview-library-create.service.ts`, `superadmin-libraries-overview-library-detail-query.service.ts`, `superadmin-libraries-overview-library-directory-query.service.ts`, `superadmin-libraries-overview-library-update.service.ts`, `superadmin-libraries-overview-manager-module-update.service.ts`, `superadmin-libraries-overview-orchestrator.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-libraries-overview-enriched-directory.repository.ts`, `superadmin-libraries-overview-read.repository.ts`, `superadmin-libraries-overview-search.repository.ts`, `superadmin-libraries-overview-settings.repository.ts`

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
