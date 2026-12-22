# Admin Dashboard Reports — Forbidden Patterns

- **Retired route aliases:** Do not create or link `/admin/admin_reports`, `/admin/admin_dashboard/dashboard_reports/admin_reports_main`, or any compatibility alias for retired report routes.
- **Nested capability folders:** Do not recreate nested business sub-submodules inside `dashboard_reports/`; keep all code in canonical category folders.
- **Sibling submodules:** Do not import business components, hooks, mocks, state, types, or utilities from sibling submodules.
- **Extra `url_config` exports:** `config/admin_dashboard_reports.url_config.ts` must export only `ADMIN_DASHBOARD_REPORTS_ROUTES` and `ADMIN_DASHBOARD_REPORTS_API`.
- **Fake fallbacks:** Do not silently render demo fixtures when `isFrontendDemoModeEnabled()` is false or when `GET /api/v1/admin/reports` fails.
- **Invented endpoints:** Do not wire PDF generation or email report delivery until verified backend endpoints are added.
- **Raw error leakage:** Do not surface raw `error.message`, stack traces, or unlocalized backend exception codes for network/timeout/5xx errors; route through `resolveAdminDashboardReportsErrorMessage()`.
- **Cross-scope cache leaks:** Do not use unconditional `keepPreviousData` or omit `libraryId`/`branchId`/`userId`/`role` from live TanStack Query keys.
- **Missing CSS classes:** Do not use nonexistent classes (`admin-dynamic-width-*`, `text-badge`, `text-body`, `text-kpi`, `text-page-title`, `text-section-title`, `text-purple`, `border-info-bg`).
- **Canvas-only color exceptions:** Do not embed raw hex/RGB colors in JSX/TSX; only CSS custom property fallbacks inside `resolveAdminReportsChartPalette()` are allowed for ApexCharts canvas rendering.
- **Evidence-based claims:** Do not claim live browser/Playwright/backend runtime verification when runtime checks are waived or unexecuted.
- **Feature preservation:** Do not remove existing controls, `sr-only` accessibility markers, or regression tests to silence checks.
