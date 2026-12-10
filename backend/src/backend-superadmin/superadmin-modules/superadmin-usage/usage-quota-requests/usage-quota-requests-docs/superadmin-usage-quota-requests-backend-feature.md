# superadmin-usage / usage-quota-requests — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-usage` | Sub-module: `usage-quota-requests`

## 2. Business Purpose & Scope
- Manages superadmin operations for `usage-quota-requests` within `superadmin-usage` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/superadmin/usage-quota-requests/approve` (superadmin-usage-quota-requests-command.controller.ts)
- `POST /api/v1/superadmin/usage-quota-requests/:id/approve` (superadmin-usage-quota-requests-command.controller.ts)
- `POST /api/v1/superadmin/usage-quota-requests/reject` (superadmin-usage-quota-requests-command.controller.ts)
- `POST /api/v1/superadmin/usage-quota-requests/:id/reject` (superadmin-usage-quota-requests-command.controller.ts)
- `GET /api/v1/superadmin/usage-quota-requests` (superadmin-usage-quota-requests-query.controller.ts)
- `GET /api/v1/superadmin/usage-quota-requests/kpis` (superadmin-usage-quota-requests-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (6): `superadmin-usage-quota-requests-command-response.dto.ts`, `superadmin-usage-quota-requests-filter.dto.ts`, `superadmin-usage-quota-requests-quota-request-approve-request.dto.ts`, `superadmin-usage-quota-requests-quota-request-kpis-response.dto.ts`, `superadmin-usage-quota-requests-quota-request-list-response.dto.ts`, `superadmin-usage-quota-requests-quota-request-reject-request.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-usage-quota-requests-command.controller.ts`, `superadmin-usage-quota-requests-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-usage-quota-requests-authorization.service.ts`, `superadmin-usage-quota-requests-orchestrator.service.ts`, `superadmin-usage-quota-requests-quota-request-approve.service.ts`, `superadmin-usage-quota-requests-quota-request-kpis-query.service.ts`, `superadmin-usage-quota-requests-quota-request-list-query.service.ts`, `superadmin-usage-quota-requests-quota-request-reject.service.ts`, `superadmin-usage-quota-requests-review-preparation.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-usage-quota-requests-pending-read.repository.ts`, `superadmin-usage-quota-requests-read.repository.ts`, `superadmin-usage-quota-requests-search.repository.ts`, `superadmin-usage-quota-requests-write.repository.ts`

## 10. Entities & Schema Ownership
- `superadmin-usage-quota-requests-quota-request.entity.ts`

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
