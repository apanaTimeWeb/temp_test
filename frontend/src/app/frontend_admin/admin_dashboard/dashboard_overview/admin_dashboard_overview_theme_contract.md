# admin_dashboard_dashboard_overview — Theme Contract

## Source-derived semantic tokens (Tailwind v3 `tailwind.config.js` verified)

- **Surfaces & Borders:** `bg-card`, `bg-input`, `bg-surface-highlight`, `bg-surface-hover`, `border-border`, `border-border-focus`, `admin-kpi-surface--{primary,success,warning,info,danger}`
- **Text & Brand:** `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`
- **Status & Badges:** `bg-success-bg`, `text-success-text`, `border-success`, `bg-warning-bg`, `text-warning-text`, `border-warning`, `bg-danger-bg`, `text-danger-text`, `border-danger`, `bg-info-bg`, `text-info-text`, `border-info`, `bg-purple-bg`, `text-purple-text`
- **Skeletons:** `bg-skeleton-base`, `motion-safe:animate-pulse`
- **Progress Accents:** `accent-success`, `accent-warning`, `accent-danger` (on native `<progress>`)
- **Shadows & Focus:** `shadow-card`, `shadow-popover`, `focus-visible:ring-focus-ring`
- **Charts (decorative SVG sparklines):** `var(--chart-primary)`, `var(--chart-success)`, `var(--chart-warning)`, `var(--chart-info)`, `var(--chart-danger)`
- **Z-index:** `z-10` sticky table header (`<thead>`)
- **Motion:** `motion-safe:transition-colors`, `motion-safe:transition-all`, `motion-safe:transition-transform`, `motion-safe:transition-opacity`, `motion-safe:duration-fast`, `motion-safe:duration-base`, `motion-safe:duration-xslow`, `motion-safe:animate-spin`, `motion-reduce:hidden`

## Removed broken / nonexistent classes
- `admin-dynamic-width-*` → replaced with native accessible `<progress max={100} value={clampedOccupancy}>`
- `text-purple` → replaced with `text-purple-text`
- `text-micro` → replaced with `text-xs`
- `text-section-title`, `text-body` (in `error.tsx`/`not-found.tsx`) → replaced with `text-base`, `text-sm`
- `min-w-[160px]` → replaced with `min-w-40`

## Responsive contract
- KPI cards: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`
- Operations pulse cards: `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4`
- Leaderboard: mobile card-stack (`md:hidden`) and sticky-header horizontal-scroll desktop table (`hidden md:block overflow-x-auto`) with virtualization beyond 50 rows.
- Logical RTL spacing/alignment utilities (`ms-auto`, `me-1`, `text-start`, `text-end`, `end-0`) and `break-words` / `line-clamp-2` for 2× translated text length.

## Accessibility contract
- Minimum `44px` touch target (`min-h-11`) on all buttons, links, date inputs, and sortable column headers.
- Explicit `focus-visible:ring-2 focus-visible:ring-focus-ring` on all interactive controls.
- Decorative icons use `aria-hidden="true"`, `size={18}`, `strokeWidth={2}`.
- Native `<progress>` meter with localized `aria-label`.
- Browser-based WCAG & visual verification across all 7 viewports remains `DEFERRED_TO_HOST_RUNTIME`.
