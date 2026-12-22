# Admin finance-payments Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (`finance-auto-suspend`, `finance-referrals`, `finance-refunds`, `finance-security-deposits`) from `finance-payments`.**
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `admin-finance/common/`, `admin-finance/shared/` or loose business files at the `admin-finance` root.**
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call `AdminFinancePaymentsRepository` directly from controllers; only `AdminFinancePaymentsService` may call it.**
   Rule: 7, 8, 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Rule: 7, 89, 29

5. **Never trust `libraryId`, `receivedBy`, or `actorId` from request body/query/headers for authorization or audit; always use verified JWT context (`@AdminTenantId()`, `@AdminTenantScope()`).**
   Rule: 0G, 83

6. **Never post unbalanced or mutable ledger entries — every payment and reversal must write a balanced `DEBIT`/`CREDIT` pair to immutable `public.ledger_entries` using `BigInt` minor units.**
   Rule: 109, Gate 6

7. **Never drop `Idempotency-Key` (`required: true`) on `POST /` or `PATCH /:id/reverse`, and never omit `::public.admin_payments_*_enum` / `::public.admin_members_fee_status_enum` casts or `ESCAPE '\\'` in SQL.**
   Rule: 103, live PostgreSQL parity

8. **Never use inline or lowercase event strings; use `ADMIN_FINANCE_PAYMENTS_EVENTS` (`FINANCE.PAYMENT.*`).**
   Rule: 50
