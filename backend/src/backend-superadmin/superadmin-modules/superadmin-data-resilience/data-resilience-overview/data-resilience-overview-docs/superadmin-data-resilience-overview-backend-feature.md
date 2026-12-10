# superadmin-data-resilience / data-resilience-overview — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-data-resilience` | Sub-module: `data-resilience-overview`

## 2. Business Purpose & Scope
- Manages superadmin operations for `data-resilience-overview` within `superadmin-data-resilience` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- Reserved structural scaffold (no active HTTP endpoints exposed).

## 5. Request DTOs & Validation
- DTOs (7): `superadmin-data-resilience-overview-activity-response.dto.ts`, `superadmin-data-resilience-overview-command-response.dto.ts`, `superadmin-data-resilience-overview-quick-backup-request-request.dto.ts`, `superadmin-data-resilience-overview-recovery-objectives-response.dto.ts`, `superadmin-data-resilience-overview-resilience-metrics-response.dto.ts`, `superadmin-data-resilience-overview-sandbox-drill-request-request.dto.ts`, `superadmin-data-resilience-overview-storage-response.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-data-resilience-overview-command.controller.ts`, `superadmin-data-resilience-overview-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-data-resilience-overview-activity-query.service.ts`, `superadmin-data-resilience-overview-authorization.service.ts`, `superadmin-data-resilience-overview-quick-backup-request.service.ts`, `superadmin-data-resilience-overview-recovery-objectives-query.service.ts`, `superadmin-data-resilience-overview-resilience-metrics-query.service.ts`, `superadmin-data-resilience-overview-sandbox-drill-request.service.ts`, `superadmin-data-resilience-overview-storage-query.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-data-resilience-overview-analytics.repository.ts`, `superadmin-data-resilience-overview-read.repository.ts`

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
