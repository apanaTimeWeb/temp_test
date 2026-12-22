# manager_finance_auto_suspend — Forbidden Rules

- Keep all module files inside `frontend_manager/manager_finance/finance_auto_suspend/`. No barrels or sibling imports.
- Only call verified endpoints in `MANAGER_FINANCE_AUTO_SUSPEND_API` (`LIST`, `EXPORT_CSV`, `SUSPEND`, `REINSTATE`).
- Never enable the policy Edit button until a verified backend policy-update contract exists.
- Always pass UUIDv4 `Idempotency-Key` on `POST` suspend/reinstate mutations and reuse the same key on retry.
- Never fall back to hardcoded phone numbers (`9876543210`) or open `https://wa.me/` without validating at least 10 digits.
- Always escape CSV formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`) **inside** CSV double quotes.
- Never expose raw `res.message` or `err.message` in UI toasts or banners; map error codes through `next-intl`.
- Never use Tailwind v4 syntax (`theme(--...)`, `color-mix()`), hex colors, `rgba()`, `z-50` modals, or `console.*`.
- Never claim live runtime verification executed when waived (`DEFERRED_TO_HOST_RUNTIME`).
