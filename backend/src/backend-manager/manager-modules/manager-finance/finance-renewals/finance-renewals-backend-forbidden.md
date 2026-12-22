# Forbidden Rules: finance-renewals

- Never write or compare `admin_members.status = 'RELEASED'` (does NOT exist in live PG `public.admin_members_status_enum`); use `m.seat_id IS NULL` for `isSeatReleased` and `'EXPIRED'::public.admin_members_status_enum` on release.
- Never use `CURRENT_DATE` or server clock for expiry windows, `daysLeft`, `newExpiryDate`, receipt numbers, or CSV filenames; always resolve tenant timezone business date from `public.libraries`.
- Never cast `price_minor` or `due_fee_minor` to `::int`; always use `::bigint::text` and `BigInt`.
- Never accept payment modes outside `public.admin_payments_mode_enum` (`CASH`, `UPI`, `CARD`, `BANK`; `BANK_TRANSFER` normalized to `BANK`, `CHEQUE` rejected).
- Never emit unregistered event strings (`manager.finance.renewals.*`); only emit registered `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`, `FINANCE.PAYMENT.CREATED`, and `COMMUNICATION.NOTIFICATION.CREATED`.
- Never import sibling finance submodules.
- Never leak PII (`email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, `library_id`) in `?format=rag`.
- Never skip `branch_id` checks on reads, joins, or `autoReleaseSeats`.
- Never skip formula escaping (`=`, `+`, `-`, `@`, `\t`, `\r`) in CSV export.
