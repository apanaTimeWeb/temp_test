# Backend Contract: finance-renewals

## Base Path
`/api/v1/manager/finance/renewals`

## Endpoints (6/6)
1. `GET /api/v1/manager/finance/renewals`
   - Query: `branchId?` (UUID), `daysAhead?` (`1..365`), `filter?` (`all | expired | expiring_7 | expiring_15`), `search?` (`<=100`), `page?`, `limit?` (`<=100`), `format?` (`json | rag`)
   - Response: `ApiSuccess<ManagerFinanceRenewalRowDomain[]>` with `meta: PaginationMeta` (or envelope-wrapped PII-stripped RAG).
2. `GET /api/v1/manager/finance/renewals/export-csv`
   - Response: `ApiSuccess<{ filename, csv, count }>` (bounded `1000` rows, formula-safe CSV, tenant date filename).
3. `POST /api/v1/manager/finance/renewals/:id/renew` (`Idempotency-Key`)
   - Body: `planId?` (UUID), `amountPaidMinor` (`1..1000000000`), `discountMinor?` (`0..1000000000`), `paymentMode` (`CASH | UPI | CARD | BANK | BANK_TRANSFER->BANK`), `remark?` (`<=255`)
   - Response: `ApiSuccess<ManagerFinanceRenewalResultDomain>`
4. `POST /api/v1/manager/finance/renewals/release-seats/auto` (`Idempotency-Key`)
   - Response: `ApiSuccess<ManagerFinanceRenewalReleaseSeatResultDomain>`
5. `POST /api/v1/manager/finance/renewals/:id/release-seat` (`Idempotency-Key`)
   - Response: `ApiSuccess<ManagerFinanceRenewalReleaseSeatResultDomain>`
6. `POST /api/v1/manager/finance/renewals/:id/reminder` (`Idempotency-Key`)
   - Response: `ApiSuccess<{ memberId, sent }>`

## Live PostgreSQL Enums & Events
- `public.admin_members_status_enum`: `ACTIVE`, `EXPIRED`, `SUSPENDED`, `BLOCKED`, `PENDING` (`'RELEASED'` does NOT exist)
- `public.admin_members_fee_status_enum`: `PAID`, `DUE`
- `public.admin_seats_status_enum`: `FREE`, `OCCUPIED`, `EXPIRING`, `MAINTENANCE`, `BROKEN`
- `public.admin_payments_mode_enum`: `CASH`, `UPI`, `CARD`, `BANK`
- `public.admin_payments_status_enum`: `PAID`, `COMPLETED`, `PENDING`, `REVERSED`, `REFUNDED`, `VOIDED`
- `public.admin_notifications_priority_enum`: `LOW`, `MEDIUM`, `HIGH`, `URGENT`
- `public.manager_member_subscriptions_status_enum`: `ACTIVE`, `EXPIRED`, `SUSPENDED`, `CANCELLED`
- Registered emitted events: `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`, `FINANCE.PAYMENT.CREATED`, `COMMUNICATION.NOTIFICATION.CREATED`.
