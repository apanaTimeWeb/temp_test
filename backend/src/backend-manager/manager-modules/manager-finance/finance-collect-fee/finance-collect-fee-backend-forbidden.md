# Forbidden Rules: finance-collect-fee

- Sibling submodule imports (`finance-auto-suspend`, `finance-fines-payments`, `finance-payment-promises`, `finance-renewals`, `finance-security-deposits`, `finance-trust-scores`, `finance-subscriptions`, or any other module) are strictly forbidden.
- Never allow invalid payment modes outside live PG `public.admin_payments_mode_enum` (`CASH`, `UPI`, `CARD`, `BANK`). `BANK_TRANSFER` is normalized to `BANK`; `CHEQUE` must fail validation.
- Never use `CURRENT_DATE` or server local clock for coupon expiry or `payment_date`; always resolve tenant timezone business date from `public.libraries`.
- Never cast `bigint` minor-unit columns (`due_fee_minor`, `total_paid_minor`, `price_minor`) to `::int`; always cast `::bigint::text` and compute with `BigInt`.
- Never swallow database errors into empty arrays, `0`, or synthetic success receipts.
- Never leak PII (`email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, `library_id`) in `?format=rag` responses.
- Never trust client-supplied `receivedBy` over verified JWT `actorId` when authenticated actor identity is present.
- Never skip `branch_id` checks on reads, joins, or `manager_member_subscriptions` updates.
- Never emit unregistered outbox event names; only emit `FINANCE.PAYMENT.CREATED`.
