# Forbidden Rules: finance-fines-payments

- Never write `'PARTIAL'` to `public.manager_fines.status` (not present in live PG `public.manager_fines_status_enum`).
- Never reference `manager_fines.revision` in SQL until a forward migration adds it (live PG table has no `revision` column).
- Never rewrite applied migration `1796600000021-ManagerFinanceFinesPayments-CreateTable.ts`.
- Never import sibling finance submodules (`finance-collect-fee`, `finance-auto-suspend`, etc.).
- Never cast `amount_minor` or `waived_minor` to `::int`; always use `::bigint::text` and `BigInt`.
- Never allow invalid payment modes outside `public.admin_payments_mode_enum` (`CASH`, `UPI`, `CARD`, `BANK`).
- Never leak PII (`email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, `library_id`) in `?format=rag`.
- Never emit unregistered outbox event names (`manager.finance.fines.waived` / `manager.finance.fines.collected`).
- Never trust client-supplied `receivedBy` over verified JWT `actorId`.
- Never skip formula escaping (`=`, `+`, `-`, `@`, `\t`, `\r`) in CSV export.
