# Finance Security Deposits — Forbidden Patterns

- Never delete, hide, disable, or simplify refund settlement, exit clearance checklist, partial/full deduction, forfeit, CSV export, or print report controls.
- Never leak raw `err.message`, `error.message`, SQL, Prisma, stack traces, or internal details — always use `resolveAdminFinanceSecurityDepositsErrorMessage()`.
- Never emit unescaped CSV formula-injection payloads (`=`, `+`, `-`, `@`) — always use `escapeSecurityDepositCsvCell()`.
- Never perform optimistic deposit balance or status updates before server confirmation, and never skip UUIDv4 `Idempotency-Key` or `settleMutation.isPending` double-submit guards.
- Never omit `libraryId`, `branchId`, `userId`, or `role` from query keys or allow cross-scope `placeholderData` leaks.
- Never export anything other than `ADMIN_FINANCE_SECURITY_DEPOSITS_ROUTES` and `ADMIN_FINANCE_SECURITY_DEPOSITS_API` from `config/admin_finance_security_deposits.url_config.ts`.
- Never import sibling business modules or `ADMIN_ROUTES` in `not-found.tsx` — use `ADMIN_FINANCE_SECURITY_DEPOSITS_ROUTES.ROOT`.
- Never use invalid Tailwind v3 tokens (`focus:ring-primary`, `focus-visible:ring-primary`, `text-primary`, `text-micro`, `text-section-title`, `text-body`).
- Never introduce wildcard `@/components/ui/*` stubs, `any`, `@ts-ignore`, or `console.*`.
