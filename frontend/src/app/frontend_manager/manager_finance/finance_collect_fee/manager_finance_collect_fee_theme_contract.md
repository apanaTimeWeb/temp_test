# manager_finance_collect_fee — Theme Contract

- Host Tailwind CSS: `^3.4.14` (native `var(--color-*)` tokens only; zero `theme(--...)`, `@theme inline`, or `color-mix()`).
- Stylesheet: `components/manager_finance_collect_fee_styles/ManagerFinanceCollectFeeManager_collect_fee.css` (replaced 1,531-line legacy dump with scoped collect-fee rules).
- Preserves `--receipt-wa-green: var(--color-success)`, `color: var(--receipt-wa-green)` via `.fin-receipt-wa-icon`, and `var(--animate-duration-fast)` transitions.
- Modal uses `z-30` with `bg-page/80` scrim (never `z-50` or `bg-overlay-backdrop`).
- Status badges & inline banners pair `bg-*-bg` with `text-*-text` and `border-border`.
- Static CSS/token scan passed (`scan_u17.mjs`); browser visual check waived (`DEFERRED_TO_HOST_RUNTIME`).
