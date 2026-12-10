# superadmin-features / features-overview — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-features` | Sub-module: `features-overview`

## 2. Business Purpose & Scope
- Manages superadmin operations for `features-overview` within `superadmin-features` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/superadmin/features-overview/toggle` (superadmin-features-overview-command.controller.ts)
- `PUT /api/v1/superadmin/features-overview/plan-entitlements` (superadmin-features-overview-command.controller.ts)
- `POST /api/v1/superadmin/features-overview/simulate-guard` (superadmin-features-overview-command.controller.ts)
- `GET /api/v1/superadmin/features-overview` (superadmin-features-overview-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (6): `superadmin-features-overview-api-guard-simulation-request.dto.ts`, `superadmin-features-overview-command-response.dto.ts`, `superadmin-features-overview-filter.dto.ts`, `superadmin-features-overview-plan-entitlement-update-request.dto.ts`, `superadmin-features-overview-platform-module-state-response.dto.ts`, `superadmin-features-overview-platform-toggle-request.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-features-overview-command.controller.ts`, `superadmin-features-overview-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-features-overview-api-guard-simulation.service.ts`, `superadmin-features-overview-authorization.service.ts`, `superadmin-features-overview-candidate-provider.service.ts`, `superadmin-features-overview-plan-entitlement-update.service.ts`, `superadmin-features-overview-platform-module-state-query.service.ts`, `superadmin-features-overview-platform-toggle.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-features-overview-read.repository.ts`, `superadmin-features-overview-search.repository.ts`, `superadmin-features-overview-snapshot-read.repository.ts`, `superadmin-features-overview-write.repository.ts`

## 10. Entities & Schema Ownership
- `superadmin-features-overview-plan-feature-entitlement.entity.ts`, `superadmin-features-overview-platform-feature-default.entity.ts`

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
