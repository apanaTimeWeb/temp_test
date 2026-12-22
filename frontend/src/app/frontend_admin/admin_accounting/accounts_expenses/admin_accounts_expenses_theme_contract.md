# Accounts Expenses — Theme & Token Contract

- Consumes canonical Tailwind v3 semantic tokens from `frontend/tailwind.config.js`:
  - Surfaces: `bg-page`, `bg-card`, `bg-overlay`, `bg-input`, `bg-surface-hover`, `bg-skeleton-base`, `bg-primary`.
  - Borders & focus: `border-border`, `focus-visible:ring-border-focus`, `focus-visible:ring-focus-ring`.
  - Text: `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`.
  - Semantic statuses: `bg-success-bg` / `text-success-text`, `bg-warning-bg` / `text-warning-text`, `bg-danger-bg` / `text-danger-text`, `text-info-text`.
  - Typography: `text-xs`, `text-sm`, `text-base`.
- Replaced all 14 invalid Tailwind v3 tokens across components (`AddPage`, `TableSection`) and boundary files (`error.tsx`, `not-found.tsx`).
- Documented exception: 22 hex color lines exist solely inside standalone HTML voucher print (`utils/adminAccountsExpensesVoucherHtml.ts`) and Excel spreadsheet (`utils/adminAccountsExpensesSpreadsheet.ts`) generators where CSS variables are unavailable.
- Motion: `motion-safe:animate-pulse`, `motion-safe:transition-colors`.
