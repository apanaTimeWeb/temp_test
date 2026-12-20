# Backend Contract: finance-fines-payments

## Base Path
`/api/v1/manager/finance/fines-payments`

## Authentication & Authorization
- Guards: `JwtAuthGuard`, `RolesGuard`
- Roles: `ManagerRole.MANAGER`, `ManagerRole.BRANCH_MANAGER`, `ManagerRole.ADMIN`
- Tenant isolation: `@ManagerTenantId()` + verified `actorId`/`actorBranchId`/`actorRole` extracted from `req.tenantContext` / `req.user`.

## Endpoints (4/4)
1. `GET /api/v1/manager/finance/fines-payments`
   - Query: `branchId?` (UUID), `status?` (`PENDING | PAID | WAIVED | OVERDUE | ALL`), `search?` (`<=100`), `page?`, `limit?` (`<=100`), `format?` (`json | rag`)
   - Response: `ApiSuccess<ManagerFinanceFineDomain[]>` with `meta: PaginationMeta` (or envelope-wrapped RAG projection with PII stripped when `format=rag`).
2. `GET /api/v1/manager/finance/fines-payments/export-csv`
   - Query: same filter params as list
   - Response: `ApiSuccess<{ filename, csv, count }>` (bounded `1000` rows, formula-safe CSV, tenant business date filename).
3. `PATCH /api/v1/manager/finance/fines-payments/:id/waive`
   - Header: `Idempotency-Key`
   - Body: `waiveAmountMinor?` (`0..1000000000`), `reason` (`1..255`)
   - Response: `ApiSuccess<ManagerFinanceFineDomain>`
4. `POST /api/v1/manager/finance/fines-payments/:id/collect`
   - Header: `Idempotency-Key`
   - Body: `mode` (`CASH | UPI | CARD | BANK | BANK_TRANSFER->BANK`), `amountPaidMinor?` (`1..1000000000`), `txnId?` (`<=120`), `receivedBy?` (`<=120`), `remark?` (`<=255`)
   - Response: `ApiSuccess<ManagerFinanceFineDomain>`

## Live PostgreSQL Enums & Events
- `public.manager_fines_status_enum`: `PENDING`, `PAID`, `WAIVED`, `OVERDUE` (`PARTIAL` does NOT exist in live PG)
- `public.manager_fines_fine_type_enum`: `LATE_FEE`, `LOST_KEY`, `DISCIPLINE`, `DAMAGE`
- `public.admin_payments_mode_enum`: `CASH`, `UPI`, `CARD`, `BANK`
- `public.admin_payments_status_enum`: `PAID`, `COMPLETED`, `PENDING`, `REVERSED`, `REFUNDED`, `VOIDED`
- Emitted registered event: `FINANCE.PAYMENT.CREATED` (on `collectFine`). No registered `FINANCE.FINE.WAIVED` event exists yet (`audit_logs` only on waive).
