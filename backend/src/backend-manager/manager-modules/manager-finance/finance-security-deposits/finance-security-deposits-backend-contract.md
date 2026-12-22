# Backend Contract: finance-security-deposits

## Base Path
`/api/v1/manager/finance/security-deposits`

## Endpoints (4/4)
1. `GET /api/v1/manager/finance/security-deposits`
   - Query: `branchId?` (UUID), `status?` (`HELD | REFUNDED | FORFEITED | ALL`), `search?` (`<=100`), `page?`, `limit?` (`<=100`), `format?` (`json | rag`)
   - Response: `ApiSuccess<ManagerFinanceSecurityDepositDomain[]>` with `meta: PaginationMeta` (or envelope-wrapped PII-stripped RAG).
2. `GET /api/v1/manager/finance/security-deposits/export-csv`
   - Response: `ApiSuccess<{ filename, csv, count }>` (bounded `1000` rows, formula-safe CSV, tenant date filename).
3. `POST /api/v1/manager/finance/security-deposits/:id/deduct` (`Idempotency-Key`)
   - Body: `deductionAmountMinor` (`1..1000000000`), `reason` (`1..255`)
   - Response: `ApiSuccess<ManagerFinanceSecurityDepositDomain>`
4. `POST /api/v1/manager/finance/security-deposits/:id/refund` (`Idempotency-Key`)
   - Body: `mode?` (`CASH | UPI | CARD | BANK | BANK_TRANSFER->BANK`), `reason?` (`<=255`)
   - Response: `ApiSuccess<ManagerFinanceSecurityDepositDomain>`

## Live PostgreSQL Enums & Events
- `public.admin_security_deposits_status_enum`: `HELD`, `REFUNDED`, `FORFEITED` (`'PARTIAL_DEDUCTED'` does NOT exist)
- `public.admin_refunds_status_enum`: `PENDING`, `REQUESTED`, `APPROVED`, `PROCESSED`, `DISBURSED`, `REJECTED`
- Registered emitted events: `FINANCE.SECURITY_DEPOSIT.SETTLED`, `FINANCE.REFUND.CREATED`.
