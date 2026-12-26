# admin_seats_matrix — Theme Contract

## Active Tailwind v3 Semantic Tokens (`frontend/tailwind.config.js`)
- Surfaces & borders: `bg-page`, `bg-card`, `bg-input`, `bg-overlay`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `border-border`, `border-border-focus`.
- Brand & text: `bg-primary`, `hover:bg-primary-hover`, `bg-primary-subtle`, `text-on-primary`, `text-primary-text`, `text-text-primary`, `text-text-secondary`, `text-purple-text`, `focus:ring-focus-ring`, `focus-visible:ring-focus-ring`.
- Status pairs: `border-success` / `bg-success-bg` / `text-success-text`, `border-warning` / `bg-warning-bg` / `text-warning-text`, `border-danger` / `bg-danger-bg` / `text-danger-text`, `border-info` / `bg-info-bg` / `text-info-text`.
- Elevation: `shadow-card`, `shadow-dialog`.
- Typography: standard Tailwind v3 scale (`text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`, `text-2xl`, `text-3xl`).

## Removed Invalid Tokens
- Replaced all occurrences of `text-primary` → `text-primary-text`, `text-micro` → `text-xs`, `text-section-title` → `text-base`, `text-body` → `text-sm`, `focus:ring-primary` / `focus:ring-border-focus` → `focus:ring-focus-ring`, `focus-visible:ring-primary` / `focus-visible:ring-border-focus` → `focus-visible:ring-focus-ring`.

## Standalone Print / Excel Caveat
- `utils/adminSeatsMatrixPrintHtml.ts` and `utils/adminSeatsMatrixSpreadsheet.ts` retain isolated print/spreadsheet stylesheet hex colors (14 lines) because external print/Excel contexts do not inherit app CSS custom properties.

## Responsive & Accessibility Contract
- Floor plan grid adapts `grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10`; KPI grid adapts `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`.
- Status is always conveyed with text + icon + border in addition to color.
- All interactive controls preserve keyboard navigation, focus indicators, and `motion-safe:*` transitions.
