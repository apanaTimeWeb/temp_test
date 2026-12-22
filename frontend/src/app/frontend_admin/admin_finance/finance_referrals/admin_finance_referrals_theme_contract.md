# Finance Referrals — Theme & Token Contract

- Consumes canonical Tailwind v3 semantic tokens from `frontend/tailwind.config.js`:
  - Surfaces: `bg-page`, `bg-card`, `bg-overlay`, `bg-input`, `bg-surface-highlight`, `bg-surface-hover`, `bg-surface-zebra`, `bg-skeleton-base`, `bg-primary-subtle`.
  - Borders & focus: `border-border`, `border-border-focus`, `focus:ring-border-focus`, `focus-visible:ring-border-focus`, `focus-visible:ring-focus-ring`.
  - Text: `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-on-success`, `text-on-info`.
  - Semantic statuses: `bg-success-bg` / `text-success-text`, `bg-warning-bg` / `text-warning-text`, `bg-danger-bg` / `text-danger-text`, `bg-info-bg` / `text-info-text`.
  - Typography: `text-xs`, `text-sm`, `text-base`, `text-xl`, `text-2xl`, `text-3xl`.
- Replaced all invalid Tailwind v3 tokens across components and boundary files (`error.tsx`, `layout.tsx`, `not-found.tsx`).
- Documented exception: 25 hex color lines exist solely inside standalone HTML print leaderboard, payout voucher (`utils/adminFinanceReferralsPrintHtml.ts`), and Excel spreadsheet (`utils/adminFinanceReferralsCsvExcel.ts`) generators where CSS variables are unavailable.
- Motion: `motion-safe:animate-pulse`, `motion-safe:transition-colors`, `motion-safe:transition-opacity`, `motion-safe:transition-transform`.
