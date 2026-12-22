# Admin finance-referrals Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (`finance-auto-suspend`, `finance-payments`, `finance-refunds`, `finance-security-deposits`) from `finance-referrals`.**
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `admin-finance/common/`, `admin-finance/shared/` or loose business files at the `admin-finance` root.**
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call `AdminFinanceReferralsRepository` directly from controllers; only `AdminFinanceReferralsService` may call it.**
   Rule: 7, 8, 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Rule: 7, 89, 29

5. **Never trust `libraryId`, `authorizedBy`, or `actorId` from request body/query/headers for authorization or audit; always use verified JWT context (`@AdminTenantId()`, `@AdminTenantScope()`).**
   Rule: 0G, 83

6. **Never allow referral `balance_minor` to go negative or post unbalanced ledger journals — always guard with `balance_minor >= $3::bigint` and emit balanced `DEBIT`/`CREDIT` pairs in `public.ledger_entries`.**
   Rule: 109, Gate 6

7. **Never drop `Idempotency-Key` (`required: true`) on `POST /` or `POST /:id/vouchers`, and never omit `::public.admin_referral_payout_vouchers_mode_enum` cast or `ESCAPE '\\'` in SQL.**
   Rule: 103, live PostgreSQL parity

8. **Never use inline or lowercase event strings; use `ADMIN_FINANCE_REFERRALS_EVENTS` (`FINANCE.REFERRAL.*`).**
   Rule: 50
