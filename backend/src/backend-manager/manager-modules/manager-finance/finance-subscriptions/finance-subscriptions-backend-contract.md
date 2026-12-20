# Backend Contract: finance-subscriptions

## Base Path
`/api/v1/manager/finance/subscriptions`

## Endpoints (6/6)
1. `GET /api/v1/manager/finance/subscriptions`
   - Query: `branchId?` (UUID), `memberId?` (UUID), `status?` (`ACTIVE | EXPIRED | SUSPENDED | CANCELLED | ALL`), `search?` (`<=100`), `page?`, `limit?` (`<=100`), `format?` (`json | rag`)
   - Response: `ApiSuccess<ManagerFinanceSubscriptionDomain[]>` with `meta: PaginationMeta` (or envelope-wrapped PII-stripped RAG).
2. `GET /api/v1/manager/finance/subscriptions/export-csv`
   - Response: `ApiSuccess<{ filename, csv, count }>` (bounded `1000` rows, formula-safe CSV, tenant date filename).
3. `GET /api/v1/manager/finance/subscriptions/:id`
   - Response: `ApiSuccess<ManagerFinanceSubscriptionDomain>` (`403` cross-branch, `404` missing).
4. `PATCH /api/v1/manager/finance/subscriptions/:id/cancel` (`Idempotency-Key`)
   - Body: `reason?` (`<=255`)
   - Response: `ApiSuccess<ManagerFinanceSubscriptionDomain>` (`409` if already `CANCELLED`).
5. `POST /api/v1/manager/finance/subscriptions/:id/renew` (`Idempotency-Key`)
   - Body: `months` (`1..36`), `amountPaidMinor` (`1..1e9`), `discountMinor?` (`0..1e9`), `paymentMode` (`CASH | UPI | CARD | BANK | BANK_TRANSFER->BANK`), `referenceNo?` (`<=120`)
   - Response: `ApiSuccess<ManagerFinanceSubscriptionDomain>` (`409` if `CANCELLED`).
6. `POST /api/v1/manager/finance/subscriptions/:id/upgrade` (`Idempotency-Key`)
   - Body: `newPlanName` (`1..120`), `newShiftName` (`1..80`), `netPayableMinor` (`0..1e9`), `paymentMode?` (`CASH | UPI | CARD | BANK | BANK_TRANSFER->BANK`)
   - Response: `ApiSuccess<ManagerFinanceSubscriptionDomain>` (`409` if `CANCELLED`).

## Live PostgreSQL Enums & Events
- `public.manager_member_subscriptions_status_enum`: `ACTIVE`, `EXPIRED`, `SUSPENDED`, `CANCELLED` (note: live PG has NO `revision` column; see `ADR-001`)
- `public.admin_payments_mode_enum`: `CASH`, `UPI`, `CARD`, `BANK`
- Registered emitted events: `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED`, `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`, `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED`, `FINANCE.PAYMENT.CREATED`.
