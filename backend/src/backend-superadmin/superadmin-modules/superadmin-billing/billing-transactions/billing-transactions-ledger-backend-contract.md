# Superadmin billing-transactions-ledger Frozen API & Event Contract

Base path: `/api/v1/superadmin/billing/transactions-ledger` (also mounted at `/superadmin/billing/transactions-ledger`) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Interceptor: `SuperadminResponseInterceptor` • Pipe: `SuperadminValidationPipe` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/superadmin/billing/transactions-ledger`
- **Handler**: `SuperadminBillingTransactionsLedgerQueryController.getProjection` → `SuperadminBillingTransactionsLedgerQueryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.billing.transactions_ledger.view` (enforced via `assertSuperadminActor` + role guard `SUPERADMIN`, `PLATFORM_ADMIN`)
- **Query Params (`SuperadminBillingTransactionsLedgerFilterDto`)**:
  - `status?`: `'Success' | 'Failed' | 'Refunded' | 'Pending'`
  - `gateway?`: `'Razorpay' | 'Stripe' | 'Cashfree' | 'Dynamic UPI QR'`
  - `method?`: `'UPI' | 'Card' | 'Netbanking' | 'Direct Transfer'`
  - `format?`: `'json' | 'rag'`
- **Response DTO (`SuperadminBillingTransactionsLedgerProjectionResponseDto`)**:
  - `projection`: `{ totalTransactions, successCount, failedCount, refundedCount, grossAmount, totalFees, netSettledAmount, items: SuperadminPaymentTransactionItemDto[] }`
  - `generatedAt`: ISO-8601 timestamp string
  - Row cap: `LIMIT 200` ordered by `updated_at DESC, id DESC` (parameterized SQL filter pushdown preserves matching rows beyond the latest 200 overall).
  - Unset `utr` / `tenant` return `''` (never fabricated values). Optional `failureReason` is included when present in DB.
  - Monetary totals and 2% whole-rupee gateway fees use exact `BigInt` paise arithmetic.
- **Response Body (canonical envelope via `SuperadminResponseInterceptor`)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { "projection": { ... }, "generatedAt": "<iso>" } }
  ```
- **Query formats**: `?format=rag` returns PII-free KPI summary markdown (`format`, `module`, `total`, `document`) with zero UTRs, tenants, failure reasons, or raw item payloads.

## Table Ownership & Cross-Submodule Read Boundary
- **Read-only table**: `public.superadmin_billing_invoices_records` (same-DB `MASTER_DB`, DDL/write owner: `billing-invoices`).
- Zero sibling `@Module`, service, repository, or DTO imports; zero writes or DDL statements.

## Emitted Domain Events
None.

## Consumed Events
None declared.

## Known Contract Notes
- Unknown legacy `gateway` values normalize to `'Razorpay'` and unknown legacy `method` values normalize to `'UPI'` to stay within the agreed frontend enum union.
- No server-side `page`/`limit` query params are declared in the frozen frontend contract (`billing_transactions/api/superadmin_billing_transactions.api.ts`); frontend handles client-side pagination over the capped projection (`LIMIT 200`).
