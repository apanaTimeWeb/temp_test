# manager_finance_trust_scores — Theme Contract

## Governing Source
- Visual tokens: `frontend/src/app/globals.css` & `frontend/tailwind.config.js` (Tailwind CSS `^3.4.14`).
- Visual authority: `WEB_FRONTEND_UI_UX_DESIGN.md`.

## Stylesheet Inventory
- `components/manager_finance_trust_scores_styles/ManagerFinanceTrustScoresManager_trust_scores.css`

## Host Semantic Tokens Consumed
- Surfaces & text: `--color-page`, `--color-card`, `--color-input`, `--color-border`, `--color-surface-hover`, `--color-text-primary`, `--color-text-secondary`, `--shadow-card`, `--radius-md`.
- Brand & focus: `--color-primary`, `--color-primary-subtle`, `--color-primary-text`, `--color-focus-ring`.
- Status pairs: `--color-success` / `--color-success-bg` / `--color-success-text`, `--color-warning` / `--color-warning-bg` / `--color-warning-text`, `--color-danger` / `--color-danger-bg` / `--color-danger-text`, `--color-info-bg`.
- Motion & retained contract token: `--animate-duration-fast` (with `prefers-reduced-motion: reduce`), `--receipt-wa-green: var(--color-success)`.

## Compliance Invariants
- Zero Tailwind v4 `theme(--...)`, `@theme inline`, or `color-mix()`.
- Zero hardcoded hex or `rgba()` literals inside module CSS or TSX.
- Native semantic `<progress>` bar (`fin-trust-progress`) replaces unstyled dynamic width classes.
- Interactive elements maintain `min-h-11` (44px) touch target and `focus-visible:ring-2 focus-visible:ring-focus-ring`.
- Live visual/browser theme regression: `DEFERRED_TO_HOST_RUNTIME`.
