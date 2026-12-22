# Manager members-group-admission Forbidden Practices

1. Never import sibling sub-modules (`members-alumni`, `members-directory`, `members-enquiries`, `members-id-card-generator`, `members-new-admission`, `members-referral-bonus`).
2. Never use relative imports, barrel `index.ts`, `any`, `@ts-ignore`, `require()`, `console.*`, `process.env`, or raw HTTP status literals.
3. Never trust client `libraryId` / `x-library-id` or allow cross-branch reads, options, seat/locker writes, or group admissions (`403` required).
4. Never assign `seatId` or `lockerId` without `FOR UPDATE`, `library_id + branch_id` ownership, `status = 'FREE'`, duplicate check, and `revision = revision + 1`.
5. Never cast `price_minor` to `int` or split money using float math (`BigInt` division + exact remainder distribution required).
6. Never use server UTC clock directly for `join_date` / `payment_date`; always resolve tenant `businessDate` from `public.libraries.timezone`.
7. Never omit explicit PG enum casts on live enum columns or write fake `revision` updates on tables without `revision` (`manager_admission_groups`, `manager_seat_allocation_history`, `manager_member_subscriptions`).
8. Never rewrite applied migration `1796600000026` (document drift in `ADR-001`).
9. Never emit unregistered event names (`manager.members.group_admission.created` replaced by registered events).
10. Never leak coordinator/member PII in `?format=rag` responses or `audit_logs`, never use Devanagari in locale JSONs, and keep all non-test `.ts` files `<= 200` lines with 2-line headers.
