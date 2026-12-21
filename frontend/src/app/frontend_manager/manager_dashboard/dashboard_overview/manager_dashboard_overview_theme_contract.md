# manager_dashboard_overview — Theme Contract

## Governing Source

- `WEB_FRONTEND_UI_UX_DESIGN.md` (visual tokens, contrast, accessibility, motion)
- `WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md` (module CSS isolation)
- Host Tailwind CSS version: `^3.4.14` (strictly v3-compatible CSS — zero `theme(--...)`, `@theme inline`, or `color-mix()`).

## Module Styling

- Standalone CSS removed (`ManagerDashboardOverviewManager_dashboard.css` deleted on 2026-12-21); all views, KPIs, and seat matrix cells consume native Tailwind CSS v3.4.14 semantic classes directly.

## Semantic CSS Variables Consumed

- `--bg-card` (fixed card surfaces for `.mgr-cash-drawer-surface` and `.mgr-kpi-surface--*`, replacing invalid `--color-text-primary` gradient)
- `--border`
- `--border-focus`
- `--danger`, `--danger-bg`, `--danger-text`
- `--primary`
- `--success`, `--success-bg`, `--success-text`
- `--text-secondary`
- `--warning`, `--warning-bg`, `--warning-text`

## Component Token Invariants

- All status badges and icon chips pair `bg-*-bg` with `text-*-text` (e.g., `bg-warning-bg text-warning-text`, `bg-info-bg text-info-text`, `bg-success-bg text-success-text`, `bg-danger-bg text-danger-text`).
- Empty states and muted descriptions use `text-text-secondary` (no bare `text-secondary`).
- Interactive controls use `min-h-11` touch targets and `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`.
- Animations respect `@media (prefers-reduced-motion: reduce)` and `motion-safe:` prefixes.
- Zero hex colors, zero `rgba()` literals, zero inline palette styles.

## Verification Status

- Static token/CSS audit: passed (`scan_u14.mjs`: 0 Tailwind v4 syntax, 0 hex, 0 `rgba()`).
- Browser visual regression across light/dark themes and viewports: waived / `DEFERRED_TO_HOST_RUNTIME`.
