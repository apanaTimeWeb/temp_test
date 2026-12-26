# Admin finance-refunds Frozen API & Event Contract

Base path: `/api/v1/admin/finance/refunds` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` • Feature: `@RequireFeature('admin:finance-refunds')` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints

### 1. `POST /api/v1/admin/finance/refunds`
- **Handler**: `AdminFinanceRefundsCommandController.createRefund` -> `AdminFinanceRefundsService.createRefund()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **DTO**: `AdminFinanceRefundCreateDto` (`branchId`, `memberId`, optional `paymentId`, `securityDepositId`, strict `exitDate` `YYYY-MM-DD`, `depositHeldMinor`/`deductionAmountMinor` `0..MAX_SAFE_INTEGER`, `refundAmountMinor` `1..MAX_SAFE_INTEGER`, `currency`, `reason`, optional `paymentMethod`)
- **Behavior**: Verifies JWT `actorId` (`401` if missing), verifies member/payment/deposit ownership in `(libraryId, branchId)` (`404` if missing), inserts refund in `PENDING`, writes `audit_logs` and `outbox_events` (`FINANCE.REFUND.CREATED`).
- **Status**: `201 Created`, `400`, `401`, `404`, `409`.

### 2. `PATCH /api/v1/admin/finance/refunds/:id/status`
- **Handler**: `AdminFinanceRefundsCommandController.updateStatus` -> `AdminFinanceRefundsService.updateStatus()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **DTO**: `AdminFinanceRefundStatusDto` (`status` in `PENDING|REQUESTED|APPROVED|PROCESSED|DISBURSED|REJECTED`, deprecated ignored `processedBy`, optional `rejectionReason`, optional `paymentMethod`, optional `transactionUtr`, optional `beneficiaryAccount`, optional `receiptNumber`, optional `notes`)
- **Behavior**: Verifies JWT `actorId` (`401` if missing), ignores spoofed `processedBy`, locks row `FOR UPDATE OF r`, rejects unknown ID with `404` and finalized (`PROCESSED|DISBURSED|REJECTED`) or invalid transitions (and creator self-approval from `PENDING|REQUESTED`) with `409`, persists disbursement columns (`transaction_utr`, `beneficiary_account`, `receipt_number`, `notes`), uses tenant timezone for `processed_date`, posts balanced double-entry `ledger_entries` (`SECURITY_DEPOSIT_LIABILITY` / `MEMBER_REFUND_EXPENSE` DEBIT vs `UPI_CLEARING` / `BANK_SETTLEMENT` / `CASH_RECEIPTS` CREDIT) on `PROCESSED|DISBURSED`, updates linked `admin_security_deposits` (`REFUNDED`) / `admin_payments` (`REFUNDED` when full amount), writes `audit_logs` and `outbox_events` (`FINANCE.REFUND.STATUS_UPDATED`).
- **Status**: `200 OK`, `400`, `401`, `404`, `409`.

### 3. `GET /api/v1/admin/finance/refunds`
- **Handler**: `AdminFinanceRefundsQueryController.listRefunds` -> `AdminFinanceRefundsService.listRefunds()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `AdminFinanceRefundsListQueryDto` (`branchId`, `status`, `format` in `json|rag`, `page`, `limit`, `search`, strict `dateFrom`/`dateTo` `YYYY-MM-DD`)
- **Behavior**: Uses tenant timezone CTE for date filtering, rejects invalid calendar dates or `dateFrom > dateTo` with `400`, escapes LIKE wildcards with `ESCAPE '\\'`, sorts deterministically by `r.created_at DESC, r.id DESC`, returns RAG PII-redacted array when `format=rag`.
- **Status**: `200 OK`, `400`, `401`.

## Emitted Outbox Events (Rule 50)
- `FINANCE.REFUND.CREATED` (`src/core/event-registry.constants.ts:238`)
- `FINANCE.REFUND.STATUS_UPDATED` (`src/core/event-registry.constants.ts:239`)

## Consumed Events
None.
