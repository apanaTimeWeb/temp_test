# superadmin-settings / settings-general — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-settings` | Sub-module: `settings-general`

## 2. Business Purpose & Scope
- Manages superadmin operations for `settings-general` within `superadmin-settings` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `PUT /api/v1/superadmin/settings-general` (superadmin-settings-general-command.controller.ts)
- `PATCH /api/v1/superadmin/settings-general` (superadmin-settings-general-command.controller.ts)
- `POST /api/v1/superadmin/settings-general/reset` (superadmin-settings-general-command.controller.ts)
- `GET /api/v1/superadmin/settings-general` (superadmin-settings-general-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (13): `superadmin-settings-general-branch-defaults-policy-request.dto.ts`, `superadmin-settings-general-command-response.dto.ts`, `superadmin-settings-general-global-settings-response.dto.ts`, `superadmin-settings-general-gst-tax-policy-request.dto.ts`, `superadmin-settings-general-maintenance-mode-policy-request.dto.ts`, `superadmin-settings-general-platform-regional-policy-request.dto.ts`, `superadmin-settings-general-retention-policy-request.dto.ts`, `superadmin-settings-general-security-policy-request.dto.ts`, `superadmin-settings-general-settings-export-request.dto.ts`, `superadmin-settings-general-settings-reset-request.dto.ts`, `superadmin-settings-general-settings-update-request.dto.ts`, `superadmin-settings-general-subscription-grace-policy-request.dto.ts`, `superadmin-settings-general-upload-restrictions-policy-request.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-settings-general-command.controller.ts`, `superadmin-settings-general-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-settings-general-authorization.service.ts`, `superadmin-settings-general-branch-defaults-policy.service.ts`, `superadmin-settings-general-global-settings-query.service.ts`, `superadmin-settings-general-gst-tax-policy.service.ts`, `superadmin-settings-general-maintenance-mode-policy.service.ts`, `superadmin-settings-general-platform-regional-policy.service.ts`, `superadmin-settings-general-retention-policy.service.ts`, `superadmin-settings-general-security-policy.service.ts`, `superadmin-settings-general-settings-export.service.ts`, `superadmin-settings-general-settings-reset.service.ts`, `superadmin-settings-general-settings-update.service.ts`, `superadmin-settings-general-subscription-grace-policy.service.ts`, `superadmin-settings-general-upload-restrictions-policy.service.ts`, `superadmin-settings-general.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-settings-general-read.repository.ts`, `superadmin-settings-general-write.repository.ts`

## 10. Entities & Schema Ownership
- `superadmin-settings-general-platform-setting.entity.ts`, `superadmin-settings-general-platform-settings.entity.ts`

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
