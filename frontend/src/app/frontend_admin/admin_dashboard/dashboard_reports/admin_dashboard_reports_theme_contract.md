# Admin Dashboard Reports — Theme Contract

## Ownership

The global web design system (`frontend/tailwind.config.js` and `globals.css`) defines semantic design tokens for this **Tailwind CSS v3.4** repository. This submodule consumes those semantic tokens and does not define local palette overrides or business-aware global components.

## Verified Tailwind v3 Semantic Tokens Used

- Surfaces & cards: `bg-card`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `bg-primary`, `bg-primary-subtle`, `bg-danger-bg`, `bg-info-bg`, `bg-success-bg`, `bg-warning-bg`
- Borders & rings: `border-border`, `border-primary`, `border-danger`, `border-warning`, `border-border-focus`, `focus-visible:ring-focus-ring`
- Typography colors: `text-text-primary`, `text-text-secondary`, `text-on-primary`, `text-primary-text`, `text-success-text`, `text-danger-text`, `text-warning-text`, `text-info-text`, `text-purple-text`
- Typography sizes: `text-xs`, `text-sm`, `text-base`, `tabular-nums`, `break-words`
- Layout & elevation: `shadow-card`, `z-10` (sticky table header), `accent-primary`, native `<progress>` for occupancy bars
- Motion: `motion-safe:transition-colors`, `motion-safe:transition-opacity`, `motion-safe:transition-transform`

## Deprecated / Disallowed Classes (Removed)

Do not reintroduce classes absent from `tailwind.config.js`: `admin-dynamic-width-*`, `text-badge`, `text-body`, `text-kpi`, `text-page-title`, `text-section-title`, `text-purple`, `text-primary` (use `text-primary-text`), `focus-visible:ring-primary` (use `focus-visible:ring-focus-ring`), `border-info-bg`.

## Responsive & Logical Direction Contract

- Mobile cards render below `md`; sortable desktop table with sticky `z-10` header renders at `md+` inside `overflow-x-auto`.
- Logical utilities (`text-start`, `end-0`, `-end-6`) are used instead of hardcoded left/right offsets.
- KPI and chart grids collapse cleanly to single column on narrow screens; interactive controls enforce `min-h-11` (`44px`) touch targets.

## Accessibility Contract

- View selector uses `aria-pressed`; empty/loading states use `role="status"`; error boundaries use `role="alert"`.
- Sort buttons expose `aria-sort` and localized `aria-label` (`SORT_HEADER_ASC_ARIA` / `SORT_HEADER_DESC_ARIA`).
- Occupancy meters use native `<progress value max aria-label>` with localized `OCCUPANCY_PROGRESS_ARIA`.
- Status indicators pair icons/text with color so color is never the sole differentiator.

## Chart Palette Fallback Note

`utils/AdminDashboardReportsFormatters.ts` reads CSS custom properties (`--chart-primary`, `--chart-success`, `--chart-danger`, `--chart-warning`, `--chart-info`, `--chart-secondary`, `--text-secondary`, `--text-on-primary`, `--chart-grid`, `--bg-page`) for ApexCharts canvas rendering, with dark/light `rgb()`/`rgba()` fallbacks solely when computed styles are unavailable.
