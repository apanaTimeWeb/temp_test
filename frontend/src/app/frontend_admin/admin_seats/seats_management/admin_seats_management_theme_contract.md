# admin_seats_management — Theme Contract

## Active Tailwind v3 Semantic Tokens (`frontend/tailwind.config.js`)
- Surfaces & borders: `bg-page`, `bg-card`, `bg-input`, `bg-overlay`, `bg-overlay-backdrop`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `border-border`, `border-border-focus`.
- Brand & text: `bg-primary`, `hover:bg-primary-hover`, `text-on-primary`, `text-primary-text`, `text-text-primary`, `text-text-secondary`, `focus-visible:ring-focus-ring`.
- Status pairs: `border-success` / `bg-success-bg` / `text-success-text`, `border-warning` / `bg-warning-bg` / `text-warning-text`, `border-danger` / `bg-danger-bg` / `text-danger-text`, `bg-danger`, `text-on-danger`, `border-info` / `bg-info-bg` / `text-info-text`.
- Elevation: `shadow-card`, `shadow-dialog`.

## Removed Invalid Tokens
- Replaced all occurrences of `text-primary` → `text-primary-text`, `focus-visible:ring-primary` / `focus-visible:ring-border-focus` → `focus-visible:ring-focus-ring`, `text-section-title` → `text-base`, `text-body` → `text-sm`.

## Standalone Print / Excel Caveat
- `utils/adminSeatsManagementPrintHtml.ts` and `utils/adminSeatsManagementSpreadsheet.ts` retain isolated print/spreadsheet stylesheet hex colors (11 lines) because external print/Excel contexts do not inherit app CSS custom properties.

## Responsive & Accessibility Contract
- KPI grid adapts `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`.
- Status combines text labels + colored dot/border; action buttons maintain `min-h-11 min-w-11` touch targets and `motion-safe:*` transitions.
