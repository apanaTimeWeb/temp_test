# Accounts Daily Settlement — Theme & Token Contract

- Consumes canonical Tailwind v3 semantic tokens from `frontend/tailwind.config.js`:
  - Surfaces: `bg-page`, `bg-card`, `bg-overlay`, `bg-input`, `bg-surface-hover`, `bg-skeleton-base`, `bg-primary`.
  - Borders & focus: `border-border`, `border-border-input`, `border-primary`, `focus-visible:ring-border-focus`, `focus-visible:ring-focus-ring`.
  - Text: `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`.
  - Semantic statuses: `bg-success-bg` / `text-success-text`, `bg-warning-bg` / `text-warning-text`, `bg-danger-bg` / `text-danger-text`, `text-info-text`.
  - Typography: `text-xs`, `text-sm`, `text-base`.
- Fixed 7 invalid tokens in `error.tsx` and `not-found.tsx` (`CSS_TOKENS: {}` across entire module).
- Documented exception: 34 hex color lines exist solely inside standalone HTML print summary, handover voucher, and Excel spreadsheet generators where CSS variables are unavailable.
- Motion: `motion-safe:animate-pulse`, `motion-safe:transition-colors`.
