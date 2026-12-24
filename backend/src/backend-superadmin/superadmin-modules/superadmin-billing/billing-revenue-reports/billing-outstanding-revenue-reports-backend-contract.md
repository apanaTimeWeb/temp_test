# Superadmin billing-outstanding-revenue-reports Frozen API & Event Contract

Base path: `/api/v1/superadmin/billing/outstanding-revenue-reports` (alias `/superadmin/billing/outstanding-revenue-reports`)
Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (both controllers); `SuperadminIdempotencyInterceptor` (`POST /late-fee`)
Pipe: `SuperadminValidationPipe`

## Public HTTP Endpoints

### 1. `GET /api/v1/superadmin/billing/outstanding-revenue-reports`
- **Handler**: `SuperadminBillingOutstandingRevenueReportsQueryController.getProjection` -> `SuperadminBillingOutstandingRevenueReportsQueryService.execute()`
- **Permission**: `superadmin.billing.outstanding_reports.view`
- **Query DTO**: `SuperadminBillingOutstandingRevenueReportsFilterDto` (`agingBucket`, `status`, `format`)
- **Response**: `{ projection, kpis, generatedAt }` wrapped in `ApiResponse<T>` envelope.
- **Query Formats**: `?format=rag` returns PII-free markdown summary (omits `contact` email and `phone`).

### 2. `POST /api/v1/superadmin/billing/outstanding-revenue-reports/late-fee`
- **Handler**: `SuperadminBillingOutstandingRevenueReportsCommandController.applyLateFee` -> `SuperadminBillingOutstandingRevenueReportsCommandService.applyLateFee()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuidv4>`
- **Permission**: `superadmin.billing.outstanding_reports.update` (or fallback `superadmin.billing.invoices.update`)
- **Body DTO**: `SuperadminBillingOutstandingRevenueReportsLateFeeRequestDto` (`invoiceId`, `feeAmountInr` default 500, min 1, max 100000)
- **Guards**: Single PostgreSQL transaction; rejects `PAID`/`REFUNDED` invoices (`NOT IN ('PAID', 'REFUNDED')`), increments `revision`, writes `audit_logs` + canonical `outbox_events`.
- **Ownership note (`Rule 0A.2`)**: Directly writes sibling-owned `public.superadmin_billing_invoices_records` — migrate to owner endpoint in `billing-invoices` when approved.

## Emitted Domain Events
- `BILLING.LATE_FEE.APPLIED` (schemaVersion: `1`, aggregateId: invoice UUID or request UUID).
  - Host follow-up: register `BILLING.LATE_FEE.APPLIED` in `src/core/event-registry.constants.ts`.

## Consumed Events
- None.

## Hardening & Live E2E Repairs (2026-12-24 — Unit 04 Audit)
- **P0 Fix — TypeORM `UPDATE ... RETURNING` tuple unwrapping:** `applyLateFee()` in `write.repository.ts` now unwraps `[rows, affectedCount]` tuples via `extractReturningRows()` (previously `rows[0]` was an array, corrupting `invoiceId`/`amount` and failing live PG writes!).
- **Financial Date & Paise Precision:** `getCollectedRevenueSummary()` uses real `invoice_date` (fallback `updated_at`) with UTC `DATE_TRUNC` and preserves exact decimal paise (removed `Math.round`).
- **Overdue Queue Accuracy:** `listOutstanding()` excludes future-dated `Pending` invoices (`due_date < UTC today`); removed `'Library Tenant'` fake fallback.
- **Optimistic Lock & Validation Hygiene:** Added optional `expectedRevision` (`409` on mismatch vs `404` on missing/settled invoice) to `POST /late-fee`; sanitized Zod error messages in `command.service.ts`; sanitized RAG markdown control chars/newlines/pipes in `rag.mapper.ts`.
