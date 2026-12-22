# Admin finance-auto-suspend Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (`finance-payments`, `finance-referrals`, `finance-refunds`, `finance-security-deposits`) from `finance-auto-suspend`.**
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `admin-finance/common/`, `admin-finance/shared/` or loose business files at the `admin-finance` root.**
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call `AdminFinanceAutoSuspendRepository` directly from controllers; only `AdminFinanceAutoSuspendService` may call it.**
   Rule: 7, 8, 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Rule: 7, 89, 29

5. **Never restore a non-`SUSPENDED` member (`BLOCKED`, `EXPIRED`, `ACTIVE`, `PENDING`) via `PATCH /members/:memberId/restore` — always lock `FOR UPDATE` and enforce `status = 'SUSPENDED'` (`409`).**
   Rule: Gate 6 / Security state-transition integrity

6. **Never flip `MAINTENANCE` or `BROKEN` seats to `FREE` during `executeAutoSuspend`; only release `OCCUPIED` / `EXPIRING` seats.**
   Rule: Gate 6 resource release safety

7. **Never drop `Idempotency-Key` (`required: true`) or verified JWT `actorId` (`401`) on `PUT /rules`, `POST /execute/:branchId`, or `PATCH /members/:memberId/restore`.**
   Rule: 0G, 83, 103

8. **Never use inline or lowercase event strings; use `ADMIN_FINANCE_AUTO_SUSPEND_EVENTS` (`FINANCE.AUTO_SUSPEND.*`).**
   Rule: 50
