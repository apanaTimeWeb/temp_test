# manager_dashboard_reports — Theme Contract

## Governing Source

- `WEB_FRONTEND_UI_UX_DESIGN.md` & `WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`.
- Host Tailwind CSS: `^3.4.14` (native `var(--...)` CSS only — zero `theme(--...)`, `@theme inline`, or `color-mix()`).

## Stylesheet & Chart Theme

- Stylesheet: `components/manager_dashboard_reports_styles/ManagerDashboardReportsManager_reports.css`
- Dynamic chart token hook: `hooks/useManagerDashboardReportsChartTheme.ts` (reads `--chart-*` and `--color-*` live via `getComputedStyle(document.documentElement)`, watching `class`/`data-theme` mutations).

## Semantic CSS Variables Consumed

- `--color-border`, `--color-card`, `--color-input`, `--color-surface-hover`, `--color-skeleton-base`, `--color-focus-ring`
- `--color-primary-subtle`, `--color-primary-text`, `--color-text-primary`, `--color-text-secondary`
- `--color-success-text`, `--color-danger-text`, `--color-warning-text`, `--color-info-text`
- `--radius-md`, `--radius-lg`, `--shadow-card` (with safe CSS fallbacks)
- `--chart-primary`, `--chart-success`, `--chart-warning`, `--chart-info`, `--chart-secondary`, `--chart-danger`, `--chart-grid`, `--chart-tooltip-bg`, `--chart-surface`
- Print stylesheet uses CSS system keywords (`Canvas` / `CanvasText`) — zero hex literals.

## Verification Status

- Static token/CSS scan: passed (`scan_u15.mjs`: 0 Tailwind v4 syntax, 0 hex, 0 `rgba()`).
- Browser visual regression across light/dark themes and viewports: waived / `DEFERRED_TO_HOST_RUNTIME`.
