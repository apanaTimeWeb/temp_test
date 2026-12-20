# Backend Contract: finance-payment-promises

## Base Path
`/api/v1/manager/finance/payment-promises`

## Authentication & Authorization
- Guards: `JwtAuthGuard`, `RolesGuard`
- Roles: `ManagerRole.MANAGER`, `ManagerRole.BRANCH_MANAGER`, `ManagerRole.ADMIN`
- Tenant isolation: `@ManagerTenantId()` + verified `actorId`/`actorBranchId`/`actorRole` extracted from `req.tenantContext` / `req.user`.

## Endpoints (6/6)
1. `GET /api/v1/manager/finance/payment-promises`
   - Query: `branchId?` (UUID), `status?` (`PENDING | OVERDUE | FULFILLED | BROKEN | ALL`), `search?` (`<=100`), `page?`, `limit?` (`<=100`), `format?` (`json | rag`)
   - Response: `ApiSuccess<ManagerFinancePaymentPromiseDomain[]>` with `meta: PaginationMeta` (or envelope-wrapped RAG projection with PII stripped when `format=rag`).
2. `GET /api/v1/manager/finance/payment-promises/members`
   - Response: `ApiSuccess<ManagerFinancePaymentPromiseCandidateDomain[]>` (branch-scoped, max `100`).
3. `GET /api/v1/manager/finance/payment-promises/export-csv`
   - Response: `ApiSuccess<{ filename, csv, count }>` (bounded `1000` rows, formula-safe CSV, tenant business date filename).
4. `POST /api/v1/manager/finance/payment-promises` (`Idempotency-Key`)
   - Body: `memberId` (UUID), `promisedAmountMinor` (`1..1000000000`), `expectedDate` (`YYYY-MM-DD`), `notes?` (`<=255`)
   - Response: `ApiSuccess<ManagerFinancePaymentPromiseDomain>` (`201 Created`)
5. `PATCH /api/v1/manager/finance/payment-promises/:id` (`Idempotency-Key`)
   - Body: `expectedDate?` (`YYYY-MM-DD`), `promisedAmountMinor?` (`1..1000000000`), `notes?` (`<=255`)
   - Response: `ApiSuccess<ManagerFinancePaymentPromiseDomain>` (`200 OK`; `409` if already `FULFILLED` or `BROKEN`)
6. `POST /api/v1/manager/finance/payment-promises/:id/mark-paid` (`Idempotency-Key`)
   - Response: `ApiSuccess<ManagerFinancePaymentPromiseDomain>` (`200 OK`; `409` if already `FULFILLED`)

## Live PostgreSQL Enums & Events
- `public.manager_payment_promises_status_enum`: `PENDING`, `OVERDUE`, `FULFILLED`, `BROKEN`
- `public.admin_payments_mode_enum`: `CASH`, `UPI`, `CARD`, `BANK`
- `public.admin_payments_status_enum`: `PAID`, `COMPLETED`, `PENDING`, `REVERSED`, `REFUNDED`, `VOIDED`
- `public.admin_members_fee_status_enum`: `PAID`, `DUE`
- Registered emitted event: `FINANCE.PAYMENT.CREATED` (on `markPaid`). No registered payment-promise lifecycle events exist yet (`audit_logs` only on create/update).
