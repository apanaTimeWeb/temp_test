# superadmin-billing / billing-invoices — Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `backend-superadmin` | Domain: `superadmin-billing` | Sub-module: `billing-invoices`

## 2. Business Purpose & Scope
- Manages superadmin operations for `billing-invoices` within `superadmin-billing` with strict platform-level isolation.

## 3. Actors & RBAC Permissions
- Enforced via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `SuperadminPlatformScopeGuard` using `UserRole`.

## 4. API Endpoints & Route Surface
- `POST /api/v1/superadmin/billing-invoices` (superadmin-billing-invoices-command.controller.ts)
- `PATCH /api/v1/superadmin/billing-invoices/:invoiceId` (superadmin-billing-invoices-command.controller.ts)
- `POST /api/v1/superadmin/billing-invoices/credit-notes` (superadmin-billing-invoices-command.controller.ts)
- `PUT /api/v1/superadmin/billing-invoices/failure-policy` (superadmin-billing-invoices-command.controller.ts)
- `GET /api/v1/superadmin/billing-invoices` (superadmin-billing-invoices-query.controller.ts)
- `GET /api/v1/superadmin/billing-invoices/failure-policy` (superadmin-billing-invoices-query.controller.ts)
- `GET /api/v1/superadmin/billing-invoices/:invoiceId` (superadmin-billing-invoices-query.controller.ts)

## 5. Request DTOs & Validation
- DTOs (8): `superadmin-billing-invoices-command-response.dto.ts`, `superadmin-billing-invoices-credit-note-issue-request.dto.ts`, `superadmin-billing-invoices-filter.dto.ts`, `superadmin-billing-invoices-invoice-create-request.dto.ts`, `superadmin-billing-invoices-invoice-detail-response.dto.ts`, `superadmin-billing-invoices-invoice-list-response.dto.ts`, `superadmin-billing-invoices-invoice-update-request.dto.ts`, `superadmin-billing-invoices-payment-failure-policy-update-request.dto.ts`

## 6. Response Contracts & RAG Mode (`?format=rag`)
- Active GET endpoints support `?format=rag` via module RAG mappers and OpenAPI `@ApiTags` / `@ApiOperation`.

## 7. Controllers Inventory
- `superadmin-billing-invoices-command.controller.ts`, `superadmin-billing-invoices-query.controller.ts`

## 8. Application Services Inventory
- `superadmin-billing-invoices-authorization.service.ts`, `superadmin-billing-invoices-credit-note-issue.service.ts`, `superadmin-billing-invoices-draft-create.service.ts`, `superadmin-billing-invoices-invoice-create.service.ts`, `superadmin-billing-invoices-invoice-detail-query.service.ts`, `superadmin-billing-invoices-invoice-list-query.service.ts`, `superadmin-billing-invoices-invoice-update.service.ts`, `superadmin-billing-invoices-orchestrator.service.ts`, `superadmin-billing-invoices-payment-failure-policy-update.service.ts`

## 9. Repositories & Persistence Boundary
- `superadmin-billing-invoices-promotion-basis.repository.ts`, `superadmin-billing-invoices-read.repository.ts`, `superadmin-billing-invoices-search.repository.ts`, `superadmin-billing-invoices-write.repository.ts`

## 10. Entities & Schema Ownership
- `superadmin-billing-invoices-credit-note.entity.ts`, `superadmin-billing-invoices-financial-ledger-entry.entity.ts`, `superadmin-billing-invoices-invoice-line-item.entity.ts`, `superadmin-billing-invoices-invoice.entity.ts`, `superadmin-billing-invoices-payment-receipt.entity.ts`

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
