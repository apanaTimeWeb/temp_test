# superadmin-integrations / integrations-providers — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-integrations` | Sub-module: `integrations-providers`

## 2. Business Purpose & Scope
- Manages superadmin operations for `integrations-providers` within `superadmin-integrations` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `PUT /api/v1/superadmin/integrations-providers` (superadmin-integrations-providers-command.controller.ts)
- `PUT /api/v1/superadmin/integrations-providers/:id` (superadmin-integrations-providers-command.controller.ts)
- `PATCH /api/v1/superadmin/integrations-providers/:id` (superadmin-integrations-providers-command.controller.ts)
- `POST /api/v1/superadmin/integrations-providers/:id/test` (superadmin-integrations-providers-command.controller.ts)
- `PATCH /api/v1/superadmin/integrations-providers/:id/toggle` (superadmin-integrations-providers-command.controller.ts)
- `GET /api/v1/superadmin/integrations-providers` (superadmin-integrations-providers-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (6): `superadmin-integrations-providers-command-response.dto.ts`, `superadmin-integrations-providers-filter.dto.ts`, `superadmin-integrations-providers-provider-list-response.dto.ts`, `superadmin-integrations-providers-provider-ping-request.dto.ts`, `superadmin-integrations-providers-provider-toggle-request.dto.ts`, `superadmin-integrations-providers-provider-update-request.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-integrations-providers-command.controller.ts`, `superadmin-integrations-providers-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-integrations-providers-authorization.service.ts`, `superadmin-integrations-providers-provider-list-query.service.ts`, `superadmin-integrations-providers-provider-ping.service.ts`, `superadmin-integrations-providers-provider-toggle.service.ts`, `superadmin-integrations-providers-provider-update.service.ts`, `superadmin-integrations-providers.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-integrations-providers-read.repository.ts`, `superadmin-integrations-providers-search.repository.ts`, `superadmin-integrations-providers-write.repository.ts`

## 10. Entities & Schema Ownership
- `superadmin-integrations-providers-integration-provider.entity.ts`, `superadmin-integrations-providers-provider.entity.ts`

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
