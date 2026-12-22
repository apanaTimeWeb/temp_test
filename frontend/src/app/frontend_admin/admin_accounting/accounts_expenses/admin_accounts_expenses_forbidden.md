# Accounts Expenses — Forbidden Patterns

- Never delete, hide, disable, or simplify expense creation, approval, rejection, soft-delete confirmation, voucher print, CSV, or Excel export workflows.
- Never leak raw `err.message`, `error.message`, SQL, Prisma, stack traces, or internal details — always use `resolveAdminAccountsExpensesErrorMessage()`.
- Never emit unescaped HTML or Excel formula-injection payloads (`=`, `+`, `-`, `@`) — always use `escapeExpenseExcelCell()` and `escapeExpenseHtml()`.
- Never perform optimistic expense approval/rejection/deletion before server confirmation, and never skip UUIDv4 `Idempotency-Key` or pending double-submit guards.
- Never omit `libraryId`, `branchId`, `userId`, or `role` from query keys or allow cross-scope `placeholderData` leaks.
- Never export anything other than `ADMIN_ACCOUNTS_EXPENSES_ROUTES` and `ADMIN_ACCOUNTS_EXPENSES_API` from `config/admin_accounts_expenses.url_config.ts`.
- Never import sibling business modules or `ADMIN_ROUTES` in `not-found.tsx` — use `ADMIN_ACCOUNTS_EXPENSES_ROUTES.route`.
- Never introduce invalid Tailwind v3 tokens, wildcard `@/components/ui/*` stubs, `any`, `@ts-ignore`, or `console.*`.
