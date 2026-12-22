# Finance Refunds — Forbidden Patterns

- Never delete, hide, disable, or simplify refund approval, rejection, disbursement, voucher PDF/print, WhatsApp notify, CSV, or Excel export actions.
- Never leak raw `err.message`, `error.message`, SQL, Prisma, stack traces, or internal details in toasts or error banners — always route errors through `resolveAdminFinanceRefundsErrorMessage()`.
- Never emit unescaped HTML or Excel formula-injection payloads (`=`, `+`, `-`, `@`) — always use `escapeRefundExcelCell()` and `escapeRefundHtml()`.
- Never perform optimistic financial status updates before server confirmation, and never skip UUIDv4 `Idempotency-Key` or `statusMutation.isPending` double-submit protection.
- Never omit `libraryId`, `branchId`, `userId`, or `role` from query keys or allow cross-scope `placeholderData` leaks.
- Never export anything other than `ADMIN_FINANCE_REFUNDS_ROUTES` and `ADMIN_FINANCE_REFUNDS_API` from `config/admin_finance_refunds.url_config.ts`.
- Never import sibling business modules or `ADMIN_ROUTES` in `not-found.tsx` — use `ADMIN_FINANCE_REFUNDS_ROUTES.ROOT`.
- Never use invalid Tailwind v3 tokens (`text-primary`, `bg-surface-elevated`, `text-micro`, `text-badge`, `text-body`, `text-section-title`, `focus:ring-primary`, `focus-visible:ring-primary`).
- Never introduce wildcard `@/components/ui/*` stubs, `any`, `@ts-ignore`, `console.*`, or mock fallbacks in production code.
