# Accounts Daily Settlement — Forbidden Patterns

- Never delete, hide, disable, or simplify settlement approval, discrepancy flagging (4 resolution strategies), CSV/Excel export, print summary, or handover voucher print flows.
- Never leak raw `err.message`, `error.message`, SQL, Prisma, stack traces, or internal details — always use `resolveAdminAccountsDailySettlementErrorMessage()`.
- Never emit unescaped HTML or Excel formula-injection payloads (`=`, `+`, `-`, `@`) — always use `escapeSettlementExcelCell()` and `escapeSettlementHtml()`.
- Never perform optimistic settlement verification before server confirmation, and never skip UUIDv4 `Idempotency-Key` or pending double-submit guards.
- Never omit `tenantId`, `branchId`, `userId`, or `role` from query keys or allow cross-scope `placeholderData` leaks.
- Never export anything other than `ADMIN_ACCOUNTS_DAILY_SETTLEMENT_ROUTES` and `ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API` from `config/admin_accounts_daily_settlement.url_config.ts`.
- Never import sibling business modules or `ADMIN_ROUTES` in `not-found.tsx` — use `ADMIN_ACCOUNTS_DAILY_SETTLEMENT_ROUTES.root`.
- Never leave `ADMIN_ACCOUNTS_DAILY_SETTLEMENT` keys unsynced with `frontend/src/lib/locales/admin_merged_{en,hi}.json`.
- Never introduce invalid Tailwind v3 tokens, wildcard stubs, `any`, `@ts-ignore`, or `console.*`.
