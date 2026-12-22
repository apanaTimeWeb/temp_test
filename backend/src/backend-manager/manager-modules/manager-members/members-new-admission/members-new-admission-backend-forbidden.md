# Manager members-new-admission Forbidden Practices

1. Never import sibling sub-modules (`members-alumni`, `members-directory`, `members-enquiries`, `members-group-admission`, `members-id-card-generator`, `members-referral-bonus`).
2. Never use relative imports, barrel `index.ts`, `any`, `@ts-ignore`, `require()`, `console.*`, `process.env`, or raw numeric HTTP status literals.
3. Never silently coerce invalid `paymentMode` values to `'CASH'` (strict `400` validation required).
4. Never trust client `libraryId` / `x-library-id` or allow cross-branch options, coupon validation, referrer lookup, enquiry conversion, seat/locker writes, or admission (`403` required).
5. Never exceed live PG widths (`gender <= 24`, `department <= 80`) or cast minor units to `int` / compute coupon discounts with floats (`BigInt` required).
6. Never use `CURRENT_DATE`, server UTC clock, or `Date.now()` receipts; always resolve tenant `businessDate` from `public.libraries.timezone`.
7. Never write fake `revision` updates on tables without `revision` (`manager_seat_allocation_history`, `manager_member_subscriptions`, `manager_payment_promises`) or omit explicit PG enum casts.
8. Never emit unregistered event names (`manager.members.new_admission.created`).
9. Never expose PII (`referrers`, `name`, `phone`, `email`, `libraryId`, secrets) in `?format=rag` responses or `audit_logs`.
10. Never use Devanagari in locale JSONs, exceed 200 lines in non-test `.ts` files, or omit 2-line headers.
