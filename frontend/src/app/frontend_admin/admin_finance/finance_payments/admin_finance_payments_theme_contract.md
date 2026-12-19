# admin_finance_payments — Theme Contract

## Active Tailwind v3 Semantic Tokens (`frontend/tailwind.config.js`)
- Surfaces & borders: `bg-page`, `bg-card`, `bg-input`, `bg-overlay`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `border-border`, `border-border-focus`.
- Brand & text: `bg-primary`, `hover:bg-primary-hover`, `bg-primary-subtle`, `text-on-primary`, `text-primary-text`, `text-text-primary`, `text-text-secondary`, `focus:ring-border-focus`, `focus-visible:ring-border-focus`.
- Status & payment mode pairs: `success`, `warning`, `danger`, `info`, `purple-bg`/`purple-text`.
- Elevation: `shadow-card`.

## Removed Invalid Tokens
- Replaced all occurrences of `text-primary` → `text-primary-text`, `text-micro` → `text-xs`, `text-badge` → `text-xs`, `text-body` → `text-sm`, `text-section-title` → `text-base`, `focus:ring-primary` → `focus:ring-border-focus`, `focus-visible:ring-primary` → `focus-visible:ring-border-focus`.

## Standalone Print / Thermal Receipt / Excel Caveat
- Standalone print, invoice, thermal receipt, and Excel HTML helpers retain isolated CSS hex colors (27 lines) required outside the app CSS cascade.
