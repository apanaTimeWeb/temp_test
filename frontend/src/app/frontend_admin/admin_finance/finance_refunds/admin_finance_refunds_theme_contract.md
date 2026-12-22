# Finance Refunds — Theme & Token Contract

- Consumes canonical Tailwind v3 semantic tokens from `frontend/tailwind.config.js`:
  - Surfaces: `bg-page`, `bg-card`, `bg-overlay`, `bg-input`, `bg-surface-highlight`, `bg-surface-hover`, `bg-surface-zebra`, `bg-skeleton-base`.
  - Borders & focus: `border-border`, `border-border-focus`, `focus:ring-border-focus`, `focus-visible:ring-border-focus`, `focus-visible:ring-focus-ring`.
  - Text: `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-on-success`, `text-on-info`.
  - Semantic statuses: `bg-success-bg` / `text-success-text`, `bg-warning-bg` / `text-warning-text`, `bg-danger-bg` / `text-danger-text`, `bg-info-bg` / `text-info-text`.
  - Typography: `text-xs`, `text-sm`, `text-base`, `text-xl`, `text-2xl`, `text-3xl`, `text-4xl`.
- Replaced 45 invalid tokens across 6 components and route boundary files (`error.tsx`, `layout.tsx`, `not-found.tsx`).
- Documented exception: 21 hex color lines exist solely inside standalone HTML print voucher (`utils/adminFinanceRefundsPrintHtml.ts`) and Excel spreadsheet (`utils/adminFinanceRefundsCsvExcel.ts`) generators where CSS variables are unavailable.
- Motion: `motion-safe:animate-pulse`, `motion-safe:transition-colors`, `motion-safe:transition-opacity`, `motion-safe:transition-transform`.
