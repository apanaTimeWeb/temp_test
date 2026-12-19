# admin_lockers_matrix — Theme Contract

## Active Tailwind v3 Semantic Tokens (`frontend/tailwind.config.js`)
- Surfaces & borders: `bg-page`, `bg-card`, `bg-input`, `bg-overlay`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `border-border`, `border-border-focus`.
- Brand & text: `bg-primary`, `hover:bg-primary-hover`, `bg-primary-subtle`, `text-on-primary`, `text-primary-text`, `text-text-primary`, `text-text-secondary`, `focus:ring-border-focus`, `focus-visible:ring-border-focus`.
- Status pairs: `border-success`/`bg-success-bg`/`text-success-text`, `border-warning`/`bg-warning-bg`/`text-warning-text`, `border-danger`/`bg-danger-bg`/`text-danger-text`, `border-info`/`bg-info-bg`/`text-info-text`.
- Elevation: `shadow-card`, `shadow-dialog`.

## Removed Invalid Tokens
- Replaced all occurrences of `text-primary` → `text-primary-text`, `text-micro` → `text-xs`, `text-section-title` → `text-base`, `text-body` → `text-sm`, `focus:ring-primary` → `focus:ring-border-focus`, `focus-visible:ring-primary` → `focus-visible:ring-border-focus`.

## Standalone Print / Excel Caveat
- `utils/adminLockersMatrixPrintHtml.ts` and `utils/adminLockersMatrixSpreadsheet.ts` retain isolated print/spreadsheet stylesheet hex colors (12 lines) required for standalone export rendering.
