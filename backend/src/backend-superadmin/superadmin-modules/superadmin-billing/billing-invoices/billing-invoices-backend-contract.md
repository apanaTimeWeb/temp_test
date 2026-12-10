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

### 7. `GET /api/v1/superadmin/billing/invoices/:invoiceId`
- **Handler**: `SuperadminBillingInvoicesQueryController.detail` → `SuperadminBillingInvoicesInvoiceDetailQueryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.billing.invoices.detail`
- **Validated input schemas**:
  - `SuperadminBillingInvoicesInvoiceDetailResponseDto` (superadmin-billing-invoices-invoice-detail-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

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
