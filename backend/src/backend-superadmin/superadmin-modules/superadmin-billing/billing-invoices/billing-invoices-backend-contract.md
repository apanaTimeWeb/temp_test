# Superadmin billing-invoices Frozen API & Event Contract

Base path: `/api/v1/superadmin/billing/invoices` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/billing/invoices`
- **Handler**: `SuperadminBillingInvoicesCommandController.create` → `SuperadminBillingInvoicesInvoiceCreateService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: `superadmin.billing.invoices.create`
- **Validated input schemas**:
  - `SuperadminBillingInvoicesCreateRequestSchema` (superadmin-billing-invoices-invoice-create-request.dto.ts): `invoiceId`, `tenant`, `legalName`, `billingAddress`, `cityStatePin`, `gst`, `subtotal`, `discount`, `taxType`, `method`, `status`, `billingCycle`, `email`, `phone`, `libraryId`, `gateway`
  - `SuperadminBillingInvoicesInvoiceCreateRequestDto` (superadmin-billing-invoices-invoice-create-request.dto.ts): `legalName`, `billingAddress`, `cityStatePin`, `gst`, `email`, `phone`, `libraryId`, `gateway`
  - `SuperadminBillingInvoicesCommandResponseDto` (superadmin-billing-invoices-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/superadmin/billing/invoices/:invoiceId`
- **Handler**: `SuperadminBillingInvoicesCommandController.update` → `SuperadminBillingInvoicesInvoiceUpdateService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: `superadmin.billing.invoices.update`
- **Validated input schemas**:
  - `SuperadminBillingInvoicesUpdateRequestSchema` (superadmin-billing-invoices-invoice-update-request.dto.ts): `status`, `paidAmount`, `method`, `gateway`, `failureReason`, `webhookVerified`, `expectedRevision`
  - `SuperadminBillingInvoicesInvoiceUpdateRequestDto` (superadmin-billing-invoices-invoice-update-request.dto.ts): `status`, `paidAmount`, `method`, `gateway`, `failureReason`, `webhookVerified`, `expectedRevision`
  - `SuperadminBillingInvoicesCommandResponseDto` (superadmin-billing-invoices-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `POST /api/v1/superadmin/billing/invoices/credit-notes`
- **Handler**: `SuperadminBillingInvoicesCommandController.issueCreditNote` → `SuperadminBillingInvoicesCreditNoteIssueService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: `superadmin.billing.invoices.credit_note.issue`
- **Validated input schemas**:
  - `SuperadminBillingInvoicesCreditNoteIssueSchema` (superadmin-billing-invoices-credit-note-issue-request.dto.ts): `invoiceId`, `creditAmount`, `reason`
  - `SuperadminBillingInvoicesCreditNoteIssueRequestDto` (superadmin-billing-invoices-credit-note-issue-request.dto.ts): fields not statically extractable
  - `SuperadminBillingInvoicesCommandResponseDto` (superadmin-billing-invoices-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `PUT /api/v1/superadmin/billing/invoices/failure-policy`
- **Handler**: `SuperadminBillingInvoicesCommandController.updateFailurePolicy` → `SuperadminBillingInvoicesPaymentFailurePolicyUpdateService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.billing.invoices.view`, `superadmin.billing.invoices.failure_policy.update`
- **Validated input schemas**:
  - `SuperadminBillingInvoicesPaymentFailurePolicyUpdateSchema` (superadmin-billing-invoices-payment-failure-policy-update-request.dto.ts): `maxRetries`, `retryIntervalHours`, `graceDaysBeforeSuspension`, `autoSuspendOnFinalFailure`, `notifyWhatsappOnFailure`, `notifyEmailOnFailure`
  - `SuperadminBillingInvoicesPaymentFailurePolicyUpdateRequestDto` (superadmin-billing-invoices-payment-failure-policy-update-request.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 5. `GET /api/v1/superadmin/billing/invoices`
- **Handler**: `SuperadminBillingInvoicesQueryController.list` → `SuperadminBillingInvoicesInvoiceListQueryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.billing.invoices.view`
- **Validated input schemas**:
  - `SuperadminBillingInvoicesFilterSchema` (superadmin-billing-invoices-filter.dto.ts): `search`, `status`, `billingCycle`, `gateway`, `page`, `limit`, `format`
  - `SuperadminBillingInvoicesFilterDto` (superadmin-billing-invoices-filter.dto.ts): `search`, `status`, `billingCycle`, `gateway`, `format`
  - `SuperadminBillingInvoicesInvoiceListResponseDto` (superadmin-billing-invoices-invoice-list-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 6. `GET /api/v1/superadmin/billing/invoices/failure-policy`
- **Handler**: `SuperadminBillingInvoicesQueryController.getFailurePolicy` → `SuperadminBillingInvoicesPaymentFailurePolicyUpdateService.getPolicy()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.billing.invoices.view`, `superadmin.billing.invoices.failure_policy.update`
- **Validated input schemas**:
  - `SuperadminBillingInvoicesPaymentFailurePolicyUpdateSchema` (superadmin-billing-invoices-payment-failure-policy-update-request.dto.ts): `maxRetries`, `retryIntervalHours`, `graceDaysBeforeSuspension`, `autoSuspendOnFinalFailure`, `notifyWhatsappOnFailure`, `notifyEmailOnFailure`
  - `SuperadminBillingInvoicesPaymentFailurePolicyUpdateRequestDto` (superadmin-billing-invoices-payment-failure-policy-update-request.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 7. `GET /api/v1/superadmin/billing/invoices/libraries`
- **Handler**: `SuperadminBillingInvoicesQueryController.listLibraries` -> `SuperadminBillingInvoicesInvoiceListQueryService.listLibraries()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.billing.invoices.view`
- **Response Body**: `{ success: true, data: [...], message: "OK" }` (passed through cleanly by `SuperadminResponseInterceptor`).

### 8. `GET /api/v1/superadmin/billing/invoices/:invoiceId`
- **Handler**: `SuperadminBillingInvoicesQueryController.detail` -> `SuperadminBillingInvoicesInvoiceDetailQueryService.execute()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.billing.invoices.detail`

### 9. Co-Located Ledger Route — `GET /api/v1/superadmin/accounting/financial-ledger/journals`
- **Handler**: `SuperadminAccountingFinancialLedgerQueryController.listJournals` -> `SuperadminAccountingFinancialLedgerQueryService.listJournals()`
- **Permission**: `superadmin.accounting.ledger.view`
- **Query Formats**: `?format=rag` supported (`Content-Type: text/markdown; charset=utf-8`).
- **Rule 0I Note**: Split into its own sibling module requires updating `superadmin-billing.module.ts`, `master-runtime-migrations.registry.ts`, and `master-superadmin-schema.registry.ts`.

## Emitted Domain Events
### `BILLING.INVOICE.CREATED`
- Constant: `INVOICE_CREATED`
- Emitting service(s): `SuperadminBillingInvoicesInvoiceCreateService`
- Transport: via the outbox port declared in the module contracts.

### `BILLING.INVOICE.UPDATED`
- Constant: `INVOICE_UPDATED`
- Emitting service(s): `SuperadminBillingInvoicesInvoiceUpdateService`
- Transport: via the outbox port declared in the module contracts.

### `BILLING.CREDIT_NOTE.ISSUED`
- Constant: `CREDIT_NOTE_ISSUED`
- Emitting service(s): `SuperadminBillingInvoicesCreditNoteIssueService`
- Transport: via the outbox port declared in the module contracts.

### `BILLING.FAILURE_POLICY.UPDATED`
- Constant: `PAYMENT_FAILURE_POLICY_UPDATED`
- Emitting service(s): `SuperadminBillingInvoicesPaymentFailurePolicyUpdateService`
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

## Hardening & Known Contract Gaps (2026-12-20)
- **Atomic writes**: `create`, `update`, `credit-note`, and `failure-policy` now persist mutation + `audit_logs` + `outbox_events` in one `READ COMMITTED` PostgreSQL TX when live `DataSource` is initialized.
- **Optimistic locking**: `update` and `credit-note` enforce `WHERE id = $1 AND deleted_at IS NULL AND revision = $12` (returning `409 Conflict` on concurrent overwrite).
- **Exact minor-unit math**: `computeGstSplit`, `computeBillingInvoicesKpiSummary`, `update`, and `credit-note` use integer paise (`BigInt`) arithmetic.
- **Credit note balance guard**: rejects `creditAmount > balanceDue` (`BILLING.INVOICES.CREDIT_EXCEEDS_BALANCE_DUE`).
- **No fake GSTIN**: removed hardcoded `'27AABCU9603R1ZM'` fallback (now `input.gst ?? ''`).
- **Idempotency mismatch**: same `Idempotency-Key` with different payload fingerprint throws `409 Conflict` (`BILLING.INVOICES.IDEMPOTENCY_PAYLOAD_MISMATCH`).
- **Open product/contract decisions**: `libraryId` remains optional in create schema (`CONTRACT_MISSING` — currently falls back to `''`); issuing a full credit note on an unpaid (`paidAmount === 0`) invoice sets status `'Refunded'` (preserved for existing `use-cases.test.ts` contract); `Rule 0I` split of co-located `AccountingFinancialLedgerModule` requires owner approval to edit 3 external registry files.

## Hardening & Live E2E Repairs (2026-12-24 — Unit 03 Audit)
- **P0 Fix — TypeORM `RETURNING` tuple unwrapping:** `markOfflinePaymentWithAuditAndOutboxAsync`, `issueCreditNoteWithLedgerTxAsync`, `saveInvoiceWithAuditAndOutboxTx`, and `auto-generate` `ON CONFLICT ... RETURNING id` now unwrap `[rows, affectedCount]` tuples via `extractReturningRows()` (previously caused `409 REVISION_MISMATCH` on every live PG `PATCH`/`credit-note`!).
- **SQL Summary Aggregate:** `SuperadminBillingInvoicesInvoiceListQueryService` uses `computeSummaryAsync()` (`COUNT(*) FILTER` + `SUM`) instead of loading all rows into Node RAM via `allAsync()`.
- **PaginationMeta:** List response DTO now includes `meta: { total, page, limit, totalPages, hasNextPage, hasPrevPage }`.
- **Zod Error Sanitization:** All 6 services format validation errors concisely via `formatZodValidationMessage()` instead of raw JSON arrays.
- **RAG Markdown Sanitization:** Both `SuperadminBillingInvoicesRagMapper` and `SuperadminAccountingFinancialLedgerRagMapper` strip newlines/control chars/backticks/pipes and emit `Page: X of Y`.
- **Auto-Generate Expiry & Race Safety:** Excludes expired `ACTIVE` subscriptions (`expires_at IS NULL OR expires_at > NOW()`) and uses `ON CONFLICT (invoice_number) WHERE deleted_at IS NULL DO NOTHING RETURNING id`.
- **Credit Note Optimistic Lock:** Added optional `expectedRevision` to `SuperadminBillingInvoicesCreditNoteIssueSchema` (`409` on mismatch) and trimmed `invoiceId`.
