# Finance Auto-Suspend — Forbidden Patterns

- Never delete, hide, disable, or simplify member restore, grace-day policy toggle, execute auto-suspend, QR kiosk simulator, WhatsApp reminder, CSV export, or print report controls.
- Never leak raw `err.message`, `error.message`, SQL, Prisma, stack traces, or internal details — always use `resolveAdminFinanceAutoSuspendErrorMessage()`.
- Never emit unescaped CSV formula-injection payloads (`=`, `+`, `-`, `@`) — always use `escapeAutoSuspendCsvCell()`.
- Never perform optimistic member restore/suspension changes before server confirmation, and never skip UUIDv4 `Idempotency-Key` or `isMutating` double-submit guards.
- Never omit `libraryId`, `branchId`, `userId`, or `role` from query keys or allow cross-scope `placeholderData` leaks.
- Never export anything other than `ADMIN_FINANCE_AUTO_SUSPEND_ROUTES` and `ADMIN_FINANCE_AUTO_SUSPEND_API` from `config/admin_finance_auto_suspend.url_config.ts`.
- Never import sibling business modules or `ADMIN_ROUTES` in `not-found.tsx` — use `ADMIN_FINANCE_AUTO_SUSPEND_ROUTES.ROOT`.
- Never use invalid Tailwind v3 tokens (`text-micro`, `text-primary`, `text-body`, `text-section-title`, `focus:ring-primary`, `focus-visible:ring-primary`).
- Never introduce wildcard `@/components/ui/*` stubs, `any`, `@ts-ignore`, or `console.*`.
