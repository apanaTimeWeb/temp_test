# admin-staff / staff-attendance — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-admin` | Domain: `admin-staff` | Sub-module: `staff-attendance`

## 2. Business Purpose & Scope
- Manages tenant-scoped admin operations for `staff-attendance` within `admin-staff`.

## 3. Actors & RBAC Permissions
- Enforced via `AdminJwtAuthGuard`, `AdminRolesGuard`, and `AdminTenantScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/admin/staff-attendance` (admin-staff-attendance-command.controller.ts)
- `POST /api/v1/admin/staff-attendance/regularize` (admin-staff-attendance-command.controller.ts)
- `POST /api/v1/admin/staff-attendance/roster` (admin-staff-attendance-command.controller.ts)
- `POST /api/v1/admin/staff-attendance/leaves` (admin-staff-attendance-command.controller.ts)
- `PATCH /api/v1/admin/staff-attendance/leaves/:id/decision` (admin-staff-attendance-command.controller.ts)
- `GET /api/v1/admin/staff-attendance` (admin-staff-attendance-query.controller.ts)
- `GET /api/v1/admin/staff-attendance/roster` (admin-staff-attendance-query.controller.ts)
- `GET /api/v1/admin/staff-attendance/leaves` (admin-staff-attendance-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (2): `admin-staff-attendance-extra.dto.ts`, `admin-staff-attendance.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `admin-staff-attendance-command.controller.ts`, `admin-staff-attendance-query.controller.ts`

## 8. Application Services Inventory
- `admin-staff-attendance.service.ts`

## 9. Repositories & Persistence Boundary
- `admin-staff-attendance-base.repository.ts`, `admin-staff-attendance.repository.ts`

## 10. Entities & Schema Ownership
- `admin-staff-attendance-leave-request.entity.ts`, `admin-staff-attendance-record.entity.ts`, `admin-staff-attendance-roster-slot.entity.ts`

## 11. Migrations & DDL Strategy
- Schema changes tracked via migrations; soft-delete (`deleted_at`) preserved on mutable tables.

## 12. Tenant & Branch Scoping (`libraryId`, `branchId`)
- All tenant reads/writes strictly bind `libraryId` and `branchId` from verified actor context.

## 13. Idempotency & Concurrency Control
- State-changing `POST`/`PUT`/`PATCH` endpoints require `Idempotency-Key` via `AdminIdempotencyInterceptor`.

## 14. Pagination, Filtering & Sorting
- List endpoints use bounded `page` / `limit` pagination and UTC ISO-8601 timestamps.

## 15. Error Handling & i18n Keys
- Errors map to NestJS HTTP exceptions with i18n bundles in `*-locales/{en,hi}`.

## 16. Security Controls & Sanitization
- Zero `process.env` in module files, zero raw SQL in services, strict `Zod`/`DTO` validation.

## 17. External Adapters & Resilience
- External integrations isolated in `*-adapters` with explicit timeouts.

## 18. Events, Queues & Side Effects
- Asynchronous side effects decoupled via `AdminDomainEventService`.

## 19. Audit Logging & Observability
- Critical mutations emit structured audit records without PII leakage.

## 20. Localization (`en` & `hi`)
- Error and status message bundles maintained in `en` and `hi` locale files.

## 21. Testing & Verification Matrix
- Unit, harness, and fixture tests reside under `*-tests/{unit,harness,fixtures}`.

## 22. AI Repair Scope & Contracts Budget
- Governed by `AI_REPAIR_SCOPE.md` and `contracts/` (<= 7 contract files).
