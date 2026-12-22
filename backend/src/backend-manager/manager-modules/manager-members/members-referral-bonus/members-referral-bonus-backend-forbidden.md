# Manager members-referral-bonus Forbidden Practices

1. Never import sibling sub-modules (`members-alumni`, `members-directory`, `members-enquiries`, `members-group-admission`, `members-id-card-generator`, `members-new-admission`).
2. Never use relative imports, barrel `index.ts`, `any`, `@ts-ignore`, `require()`, `console.*`, `process.env`, or raw numeric HTTP status literals.
3. Never trust client `libraryId` / `x-library-id` or allow cross-branch referral reads, CSV exports, creations, approvals, or deletes (`403` required).
4. Never use float rounding on `bonus_earned_minor` / `redeemed_minor` / `balance_minor` (`BigInt` arithmetic required).
5. Never skip `FOR UPDATE`, `revision = revision + 1` on `admin_referrals`/`admin_referral_payout_vouchers`/`admin_members`, or explicit `::public.admin_referral_payout_vouchers_mode_enum` cast.
6. Never emit unregistered event names (`manager.members.referral_bonus.*`).
7. Never export unbounded CSV or skip formula-injection escaping (`^[=+\-@\t\r]`).
8. Never expose `referrer`, `referred`, `phone`, `email`, or `libraryId` in `?format=rag` responses or `audit_logs`.
9. Never use server UTC clock directly for CSV filenames (`resolveTenantBusinessDate()` required).
10. Never use Devanagari in locale JSONs, exceed 200 lines in non-test `.ts` files, or omit 2-line headers.
