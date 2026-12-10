# superadmin-plans / plans-pricing-catalog — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-plans` | Sub-module: `plans-pricing-catalog`

## 2. Business Purpose & Scope
- Manages superadmin operations for `plans-pricing-catalog` within `superadmin-plans` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/superadmin/plans/catalog` (superadmin-plans-pricing-catalog-command.controller.ts)
- `PUT /api/v1/superadmin/plans/catalog/:id` (superadmin-plans-pricing-catalog-command.controller.ts)
- `GET /api/v1/superadmin/plans/catalog` (superadmin-plans-pricing-catalog-query.controller.ts)
- `GET /api/v1/superadmin/plans/catalog/:id` (superadmin-plans-pricing-catalog-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (6): `superadmin-plans-pricing-catalog-command-response.dto.ts`, `superadmin-plans-pricing-catalog-filter.dto.ts`, `superadmin-plans-pricing-catalog-list-response.dto.ts`, `superadmin-plans-pricing-catalog-plan-create-request.dto.ts`, `superadmin-plans-pricing-catalog-plan-update-request.dto.ts`, `superadmin-plans-pricing-catalog-pricing-catalog-response.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-plans-pricing-catalog-command.controller.ts`, `superadmin-plans-pricing-catalog-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-plans-pricing-catalog-activation.service.ts`, `superadmin-plans-pricing-catalog-authorization.service.ts`, `superadmin-plans-pricing-catalog-plan-create.service.ts`, `superadmin-plans-pricing-catalog-plan-list-query.service.ts`, `superadmin-plans-pricing-catalog-plan-update.service.ts`, `superadmin-plans-pricing-catalog-pricing-catalog-query.service.ts`, `superadmin-plans-pricing-catalog-query-activation.service.ts`, `superadmin-plans-pricing-catalog-read.service.ts`, `superadmin-plans-pricing-catalog-write.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-plans-pricing-catalog-read.repository.ts`, `superadmin-plans-pricing-catalog-search.repository.ts`, `superadmin-plans-pricing-catalog-write.repository.ts`

## 10. Entities & Schema Ownership
- `superadmin-plans-pricing-catalog-pricing-plan.entity.ts`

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
