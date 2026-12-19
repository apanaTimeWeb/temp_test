# manager_finance_fines_payments — Theme Contract

- Host Tailwind CSS: `^3.4.14` (native `var(--color-*)` tokens only; zero `theme(--...)`, `@theme inline`, or `color-mix()`).
- Stylesheet: `components/manager_finance_fines_payments_styles/ManagerFinanceFinesPaymentsManager_fines_payments.css` (trimmed from 1,592-line legacy dump to scoped fines/payments rules).
- Preserves `--receipt-wa-green: var(--color-success)`, `color: var(--receipt-wa-green)` via `.fin-wa-accent`, and `var(--animate-duration-fast)` transitions.
- `ReceiptModal` uses `z-30` with `bg-page/80` scrim (never `z-50` or `bg-overlay-backdrop`).
- Static token scan passed (`scan_u18.mjs`); browser visual check waived (`DEFERRED_TO_HOST_RUNTIME`).
