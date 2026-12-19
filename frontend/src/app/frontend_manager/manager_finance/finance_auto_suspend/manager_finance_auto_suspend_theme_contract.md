# manager_finance_auto_suspend — Theme Contract

- Host Tailwind CSS: `^3.4.14` (native `var(--color-*)` tokens only; zero `theme(--...)`, `@theme inline`, or `color-mix()`).
- Stylesheet: `components/manager_finance_auto_suspend_styles/ManagerFinanceAutoSuspendManager_auto_suspend.css` (trimmed from 1,572-line legacy dump to scoped auto-suspend rules).
- Preserves `--receipt-wa-green: var(--color-success)` and `color: var(--receipt-wa-green)` via `.fin-wa-accent` plus `var(--animate-duration-fast)` transitions.
- Modals use `z-30` with `bg-page/80` scrim (never `z-50` or `bg-overlay-backdrop`).
- Status badges pair `bg-*-bg` with `text-*-text` and `border-border`.
- Static CSS/token scan passed (`scan_u16.mjs`: 0 hex, 0 `rgba()`, 0 Tailwind v4 syntax); browser visual check waived (`DEFERRED_TO_HOST_RUNTIME`).
