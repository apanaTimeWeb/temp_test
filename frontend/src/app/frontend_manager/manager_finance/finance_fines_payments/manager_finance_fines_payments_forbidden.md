# manager_finance_fines_payments — Forbidden Rules

- Keep all module files inside `frontend_manager/manager_finance/finance_fines_payments/`. No barrels or sibling imports.
- Only call verified endpoints in `MANAGER_FINANCE_FINES_PAYMENTS_API` (`LIST`, `EXPORT_CSV`, `WAIVE`, `COLLECT`).
- Always send UUIDv4 `Idempotency-Key` on `PATCH waive` and `POST collect`.
- Always pass every CSV cell through `escapeFinesCsvCell` with `\uFEFF` BOM (never unescaped template strings).
- Never claim SMS/WhatsApp/Email was "dispatched" when only opening a client draft; validate phone (`>=10` digits) and email first.
- Never re-introduce `keepPreviousData` or raw `res.message`/`err.message` in UI errors/toasts.
- Never use Tailwind v4 syntax (`theme(--...)`, `color-mix()`), hex, `rgba()`, `z-50` modals, or `console.*`.
