# superadmin-data-resilience / data-resilience-posture — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-data-resilience` | Sub-module: `data-resilience-posture`

## 2. Business Purpose & Scope
- Manages superadmin operations for `data-resilience-posture` within `superadmin-data-resilience` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/superadmin/data-resilience-posture/quick-backup` (superadmin-data-resilience-command.controller.ts)
- `GET /api/v1/superadmin/data-resilience-posture` (superadmin-data-resilience.controller.ts)
- `GET /api/v1/superadmin/data-resilience-posture/metrics` (superadmin-data-resilience.controller.ts)
- `GET /api/v1/superadmin/data-resilience-posture/rpo-rto-status` (superadmin-data-resilience.controller.ts)
- `GET /api/v1/superadmin/data-resilience-posture/recent-activity` (superadmin-data-resilience.controller.ts)
- `GET /api/v1/superadmin/data-resilience-posture/storage-breakdown` (superadmin-data-resilience.controller.ts)

## 5. Request DTOs & Validation
- DTOs (0): None

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-data-resilience-command.controller.ts`, `superadmin-data-resilience.controller.ts`

## 8. Application Services Inventory
- `superadmin-data-resilience.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-data-resilience.repository.ts`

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
