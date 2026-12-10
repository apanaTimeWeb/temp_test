# superadmin-data-archival / data-archival-retention-policy — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-data-archival` | Sub-module: `data-archival-retention-policy`

## 2. Business Purpose & Scope
- Manages superadmin operations for `data-archival-retention-policy` within `superadmin-data-archival` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `PUT /api/v1/superadmin/data-archival-retention-policy` (superadmin-data-archival-retention-policy-command.controller.ts)
- `POST /api/v1/superadmin/data-archival-retention-policy/retention/rules` (superadmin-data-archival-retention-policy-command.controller.ts)
- `PATCH /api/v1/superadmin/data-archival-retention-policy/retention/rules/:id` (superadmin-data-archival-retention-policy-command.controller.ts)
- `POST /api/v1/superadmin/data-archival-retention-policy/archive/records/:id/unarchive` (superadmin-data-archival-retention-policy-command.controller.ts)
- `POST /api/v1/superadmin/data-archival-retention-policy/archive/records/:id/legal-hold` (superadmin-data-archival-retention-policy-command.controller.ts)
- `GET /api/v1/superadmin/data-archival-retention-policy` (superadmin-data-archival-retention-policy-query.controller.ts)
- `GET /api/v1/superadmin/data-archival-retention-policy/retention/overview` (superadmin-data-archival-retention-policy-query.controller.ts)
- `GET /api/v1/superadmin/data-archival-retention-policy/archive/records` (superadmin-data-archival-retention-policy-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (8): `superadmin-data-archival-retention-policy-archive-overview-response.dto.ts`, `superadmin-data-archival-retention-policy-archived-records-response.dto.ts`, `superadmin-data-archival-retention-policy-command-response.dto.ts`, `superadmin-data-archival-retention-policy-filter.dto.ts`, `superadmin-data-archival-retention-policy-legal-hold-toggle-request.dto.ts`, `superadmin-data-archival-retention-policy-record-unarchive-request.dto.ts`, `superadmin-data-archival-retention-policy-retention-rule-update-request.dto.ts`, `superadmin-data-archival-retention-policy-retention-rules-response.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-data-archival-retention-policy-command.controller.ts`, `superadmin-data-archival-retention-policy-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-data-archival-retention-policy-archive-overview-query.service.ts`, `superadmin-data-archival-retention-policy-archived-records-query.service.ts`, `superadmin-data-archival-retention-policy-authorization.service.ts`, `superadmin-data-archival-retention-policy-execution-authorization.service.ts`, `superadmin-data-archival-retention-policy-legal-hold-toggle.service.ts`, `superadmin-data-archival-retention-policy-orchestrator.service.ts`, `superadmin-data-archival-retention-policy-record-unarchive.service.ts`, `superadmin-data-archival-retention-policy-retention-rule-update.service.ts`, `superadmin-data-archival-retention-policy-retention-rules-query.service.ts`, `superadmin-data-archival-retention-policy.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-data-archival-retention-policy-read.repository.ts`, `superadmin-data-archival-retention-policy-search.repository.ts`, `superadmin-data-archival-retention-policy-tenant-archive-read.repository.ts`, `superadmin-data-archival-retention-policy-write.repository.ts`

## 10. Entities & Schema Ownership
- `superadmin-data-archival-retention-policy-archive-record.entity.ts`, `superadmin-data-archival-retention-policy-legal-hold.entity.ts`, `superadmin-data-archival-retention-policy-retention-rule.entity.ts`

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
