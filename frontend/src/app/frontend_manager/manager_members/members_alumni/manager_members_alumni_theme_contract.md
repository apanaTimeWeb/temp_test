# manager_members_alumni — Theme Contract

## Governing Source
- Host tokens: `frontend/src/app/globals.css` & `frontend/tailwind.config.js` (Tailwind CSS `^3.4.14`).
- Visual authority: `WEB_FRONTEND_UI_UX_DESIGN.md`.

## Stylesheet Inventory
- `components/manager_members_alumni_styles/ManagerMembersAlumniManager_alumni.css`

## Host Semantic Tokens Consumed
- Surfaces & text: `--color-page`, `--color-card`, `--color-input`, `--color-border`, `--color-surface-hover`, `--color-text-primary`, `--color-text-secondary`, `--shadow-card`, `--radius-md`.
- Brand & focus: `--color-primary`, `--color-primary-hover`, `--color-primary-subtle`, `--color-primary-text`, `--color-on-primary`, `--color-on-danger`, `--color-focus-ring`.
- Status pairs: `--color-success` / `--color-success-bg` / `--color-success-text`, `--color-warning` / `--color-warning-bg` / `--color-warning-text`, `--color-danger` / `--color-danger-bg` / `--color-danger-text`, `--color-info` / `--color-info-bg` / `--color-info-text`.
- Motion: `--animate-duration-fast` with `@media (prefers-reduced-motion: reduce)`.

## Compliance Invariants
- Zero Tailwind v4 `theme(--...)`, `@theme inline`, `color-mix()`, hex, or `rgba()` literals.
- Dead ID-card CSS removed; only classes consumed by `members_alumni` are retained.
- Elevation Layer 3 (`z-30`, `bg-page/80`, `bg-overlay`) applied to both Add and Delete dialogs.
- Live visual/browser theme regression: `DEFERRED_TO_HOST_RUNTIME`.
