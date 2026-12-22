# Forbidden Rules: finance-payment-promises

- Never use `CURRENT_DATE` or server clock for `daysUntilDue`, overdue checks, `fulfilled_date`, receipt number date, or CSV filename; always resolve tenant timezone business date from `public.libraries`.
- Never reference `manager_payment_promises.revision` in SQL until a forward migration adds it (live PG table has no `revision` column).
- Never rewrite applied migration `1796600000022-ManagerFinancePaymentPromises-CreateTable.ts`.
- Never import sibling finance submodules (`finance-collect-fee`, `finance-fines-payments`, `finance-auto-suspend`, etc.).
- Never cast `promised_amount_minor` or `due_fee_minor` to `::int`; always use `::bigint::text` and `BigInt`.
- Never throw raw NestJS `ConflictException`; always use typed `ManagerFinancePaymentPromisesConflictException`.
- Never emit unregistered outbox event names (`manager.finance.payment_promises.*`); only emit registered `FINANCE.PAYMENT.CREATED`.
- Never leak PII (`email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, `library_id`) in `?format=rag`.
- Never allow updating an already `FULFILLED` or `BROKEN` promise (`409 Conflict`).
- Never skip formula escaping (`=`, `+`, `-`, `@`, `\t`, `\r`) in CSV export.
