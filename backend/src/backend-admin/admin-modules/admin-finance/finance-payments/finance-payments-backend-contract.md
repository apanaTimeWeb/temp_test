# Admin finance-payments Frozen API & Event Contract

Base path: `/api/v1/admin/finance/payments` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-payments')`) • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints

### 1. `GET /api/v1/admin/finance/payments`
- **Handler**: `AdminFinancePaymentsQueryController.listPayments` → `AdminFinancePaymentsService.listPayments()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional hint)
- **Query (`AdminFinancePaymentsListQueryDto`)**: `branchId?` (UUID), `status?` (`PAID|COMPLETED|PENDING|REVERSED|REFUNDED|VOIDED`), `mode?` (`CASH|UPI|CARD|BANK`), `format?` (`json|rag`), `search?` (max 120, `ESCAPE '\\'`), `page?`, `limit?` (1–100)
- **Response**: `200 OK` `ApiSuccess<AdminFinancePaymentDomain[]>` + `PaginationMeta`, ordered `p.payment_date DESC, p.created_at DESC, p.id DESC`. `?format=rag` redacts `studentName`, `studentPhone`, `studentEmail`, `smartId`, `receivedBy`, and secrets.

### 2. `POST /api/v1/admin/finance/payments`
- **Handler**: `AdminFinancePaymentsCommandController.createPayment` → `AdminFinancePaymentsService.createPayment()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional hint)
- **Body (`AdminFinancePaymentCreateDto`)**: `branchId` (UUID), `memberId` (UUID), `couponId?` (UUID), `paymentDate` (strict real `YYYY-MM-DD`), `amountMinor` (`1..MAX_SAFE_INTEGER`), `lateFeeMinor?` (`0..MAX_SAFE_INTEGER`), `currency?` (`^[A-Z]{3}$`, default `INR`), `mode` (`CASH|UPI|CARD|BANK`), `txnId?`, `receivedBy?` (deprecated client hint, ignored in favor of verified JWT `actorId`), `remark?`.
- **Side effects (atomic tx)**: member ownership check (`404`), collision-resistant receipt (`REC-YYYY-HEX8`), insert `public.admin_payments`, update `public.admin_members` (`total_paid_minor`, `due_fee_minor`, `fee_status`), optional coupon redemption (`409`), balanced double-entry `public.ledger_entries` journal (`DEBIT CASH_RECEIPTS` / `CREDIT MEMBER_FEE_REVENUE`), `public.audit_logs`, and `public.outbox_events` (`FINANCE.PAYMENT.CREATED` v1).
- **Errors**: `400`, `401`, `403`, `404`, `409`, `500`, `503`.

### 3. `PATCH /api/v1/admin/finance/payments/:id/reverse`
- **Handler**: `AdminFinancePaymentsCommandController.reversePayment` → `AdminFinancePaymentsService.reversePayment()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional hint)
- **Side effects (atomic tx)**: guarded `WHERE status::text IN ('PAID','COMPLETED')` (`404` missing, `409` non-reversible/already reversed), compensating `public.admin_members` balance update, balanced reversal `public.ledger_entries` journal (`DEBIT MEMBER_FEE_REVENUE` / `CREDIT CASH_RECEIPTS`), `public.audit_logs`, and `public.outbox_events` (`FINANCE.PAYMENT.REVERSED` v1).
- **Errors**: `400`, `401`, `403`, `404`, `409`, `500`, `503`.

### 4. `GET /api/v1/admin/finance/payments/fines-waivers`
- **Handler**: `AdminFinancePaymentsQueryController.listFinesAndWaivers` → `AdminFinancePaymentsService.listFinesAndWaivers()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional hint)
- **Query**: `branchId?` (UUID)
- **Response**: `200 OK` `ApiSuccess<AdminFineWaiverOverviewRow[]>` (`ADMIN.FINANCE_FINES_WAIVERS_LISTED`) reading `public.manager_fines` joined with `admin_members` and `branches`.

## Emitted Domain Events (Rule 50, schemaVersion=1)
- `FINANCE.PAYMENT.CREATED`
- `FINANCE.PAYMENT.REVERSED`

## Known Product / Host Notes (`⚠️`)
- Coupon redemption compensation on `reversePayment` IS implemented via `admin-finance-payments-coupon.helper.ts` (`reverseCouponAndLedger` decrements `admin_coupons.used_count` and posts balanced `PAYMENT_DISCOUNT_REVERSAL` journal entries).
- `manager_member_subscriptions` has NO `revision` column in live PG 18.4; fixed `write.repository.ts` to omit `revision = revision + 1`.
- `reversePayment` blocks reversal when `admin_refunds` contains `'PENDING'`, `'REQUESTED'`, `'APPROVED'`, `'PROCESSED'`, or `'DISBURSED'`.
- `IdempotencyInterceptor` is backed by durable PostgreSQL `public.idempotency_keys` and `FINANCE.PAYMENT.{CREATED,REVERSED}` are registered in `backend/src/core/event-registry.constants.ts:233-234`.
- Live PG enum-vs-migration-varchar drift on `public.admin_payments.{mode,status}` (`1796500000010` untouched per Rule 24).
- Global filter forwarding `validationErrors`/`messageKey`, BullMQ outbox relay (`REDIS_ENABLED=false`), and CI scanners remain host follow-ups.
