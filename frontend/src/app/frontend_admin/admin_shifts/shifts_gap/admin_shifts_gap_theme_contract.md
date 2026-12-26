# admin_shifts_gap — Theme Contract

## Active Tailwind v3 Semantic Tokens (`frontend/tailwind.config.js`)
- Surfaces & borders: `bg-page`, `bg-card`, `bg-input`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `border-border`, `border-border-focus`.
- Brand & text: `bg-primary`, `hover:bg-primary-hover`, `bg-primary-subtle`, `text-on-primary`, `text-primary-text`, `text-text-primary`, `text-text-secondary`, `focus-visible:ring-focus-ring`.
- Status & SVG fills: `fill-success`, `fill-warning`, `fill-danger`, `border-success`/`bg-success-bg`/`text-success-text`, `border-warning`/`bg-warning-bg`/`text-warning-text`, `border-danger`/`bg-danger-bg`/`text-danger-text`, `border-info`/`bg-info-bg`/`text-info-text`, `border-purple-text`/`bg-purple-bg`/`text-purple-text`.
- Elevation: `shadow-card`.

## Removed Invalid Tokens & Utilities
- Replaced 3 fake `admin-dynamic-width-*` classes with accessible inline `<svg>` bars (`role="img"` / `role="progressbar"`).
- Replaced `text-primary` → `text-primary-text`, `text-micro` → `text-xs`, `text-section-title` → `text-base`, `text-body` → `text-sm`, and standardized `focus-visible:ring-focus-ring` (valid token in `frontend/tailwind.config.js`).
