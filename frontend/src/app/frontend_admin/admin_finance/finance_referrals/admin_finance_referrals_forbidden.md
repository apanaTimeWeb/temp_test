# Finance Referrals — Forbidden Patterns

- Never delete, hide, disable, or simplify referral redemption, fee credit notes, Cash/UPI payout vouchers, print leaderboard, WhatsApp notify, CSV, or Excel export actions.
- Never leak raw `err.message`, `error.message`, SQL, Prisma, stack traces, or internal details in toasts or error banners — always use `resolveAdminFinanceReferralsErrorMessage()`.
- Never emit unescaped HTML or Excel formula-injection payloads (`=`, `+`, `-`, `@`) — always use `escapeReferralsExcelCell()` and `escapeReferralsHtml()`.
- Never perform optimistic referral balance deductions before server confirmation, and never skip UUIDv4 `Idempotency-Key` or `redeemMutation.isPending` double-submit guards.
- Never omit `libraryId`, `branchId`, `userId`, or `role` from query keys or allow cross-scope `placeholderData` leaks.
- Never export anything other than `ADMIN_FINANCE_REFERRALS_ROUTES` and `ADMIN_FINANCE_REFERRALS_API` from `config/admin_finance_referrals.url_config.ts`.
- Never import sibling business modules or `ADMIN_ROUTES` in `not-found.tsx` — use `ADMIN_FINANCE_REFERRALS_ROUTES.ROOT`.
- Never use invalid Tailwind v3 tokens (`text-primary`, `bg-surface-elevated`, `text-micro`, `text-badge`, `text-body`, `text-section-title`, `focus:ring-primary`, `focus-visible:ring-primary`).
- Never introduce wildcard `@/components/ui/*` stubs, `any`, `@ts-ignore`, or `console.*`.
