# Admin staff-payroll Forbidden Invariants & Anti-Patterns

1. **Never import services, repositories, DTOs, or `@Module` of siblings (`staff-attendance`, `staff-directory`).** (Rule 0A.2)
2. **Never create `admin-staff/common/`, `admin-staff/shared/`, barrel re-exports, or loose business files.** (Rules 0A.2, 84)
3. **Never use floating-point numbers for salary or ledger amounts; always use `BigInt` minor units and ISO-4217 currency.** (Rule 109)
4. **Never write single-sided or soft-deletable entries into `public.ledger_entries`.**
5. **Never skip verified JWT actor checks (`401`), `FOR UPDATE` locking, or transactional execution on `createPayroll`/`disbursePayroll`.**
6. **Never drop `Idempotency-Key` protection on `POST /` or `POST /disburse`.** (Rule 103)
7. **Never expose `bankDetails`, `transactionRef`, or `staffCode` in `?format=rag` projections.** (Rule 117)
8. **Never emit inline event strings; always use `ADMIN_STAFF_PAYROLL_EVENTS` (`ADMIN.STAFF_PAYROLL.*`, Rule 50) inside the DB transaction.**
