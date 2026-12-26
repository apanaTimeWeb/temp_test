# admin_shifts_management — Theme Contract

## Active Tailwind v3 Semantic Tokens (`frontend/tailwind.config.js`)
- Surfaces & borders: `bg-page`, `bg-card`, `bg-input`, `bg-overlay`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `border-border`, `border-border-focus`.
- Brand & text: `bg-primary`, `hover:bg-primary-hover`, `bg-primary-subtle`, `fill-primary`, `text-on-primary`, `text-primary-text`, `text-text-primary`, `text-text-secondary`, `focus:ring-focus-ring`, `focus-visible:ring-focus-ring`.
- Status pairs: `border-success` / `bg-success-bg` / `text-success-text`, `border-warning` / `bg-warning-bg` / `text-warning-text`, `border-danger` / `bg-danger-bg` / `text-danger-text`, `bg-danger`, `text-on-danger`, `border-info` / `bg-info-bg` / `text-info-text`, `border-purple-text` / `bg-purple-bg` / `text-purple-text`.
- Elevation: `shadow-card`, `shadow-dialog`.

## Removed Invalid Tokens & Utilities
- Replaced `admin-dynamic-width-*` with an accessible inline `<svg>` progress bar (`role="progressbar"`).
- Replaced `text-primary` → `text-primary-text`, `text-micro` → `text-xs`, `text-section-title` → `text-base`, `text-body` → `text-sm`, and standardized `focus:ring-focus-ring` / `focus-visible:ring-focus-ring` (valid token in `frontend/tailwind.config.js`).

## Responsive & Accessibility Contract
- KPI grid adapts 1 → 2 → 4 columns; shift cards adapt 1 → 2 → 3 columns.
- Interactive controls preserve `min-h-11`, keyboard focus outlines, and `motion-safe:*` transitions.
