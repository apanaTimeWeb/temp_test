# Forbidden Rules: finance-security-deposits

- Never query or write `'PARTIAL_DEDUCTED'` against `public.admin_security_deposits.status` (does NOT exist in live PG `public.admin_security_deposits_status_enum`).
- Never import sibling finance submodules.
- Never cast `deposit_amount_minor` or `deduction_amount_minor` to `::int`; always use `::bigint::text` and `BigInt`.
- Never use UTC `new Date()` for `refunded_date`, `processed_date`, or CSV filenames; always resolve tenant timezone business date from `public.libraries`.
- Never emit unregistered event strings (`manager.finance.security_deposits.*`); only emit registered `FINANCE.SECURITY_DEPOSIT.SETTLED` and `FINANCE.REFUND.CREATED`.
- Never skip `revision = revision + 1` on `admin_security_deposits` updates.
- Never trust client strings for `admin_refunds.processed_by`; use verified JWT `actorId`.
- Never leak PII (`email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, `library_id`) in `?format=rag`.
- Never skip formula escaping (`=`, `+`, `-`, `@`, `\t`, `\r`) in CSV export.
