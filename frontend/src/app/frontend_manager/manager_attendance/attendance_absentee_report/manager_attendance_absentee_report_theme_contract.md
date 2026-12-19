# manager_attendance_absentee_report — Theme Contract

## Module Stylesheet Inventory

- `components/manager_attendance_absentee_report_styles/ManagerAttendanceAbsenteeReportManager_absentee_report.css` (90L, Tailwind v3 compatible).

## Semantic Token References Used

- `--color-text-primary`, `--color-page`, `--color-info-bg`, `--color-danger-bg`, `--color-warning-bg`, `--color-success-bg`
- `--color-primary`, `--color-warning`, `--color-success`, `--color-danger`, `--color-info`, `--color-purple-text`
- `--color-text-on-primary`, `--color-text-on-warning`, `--color-text-on-success`, `--color-text-on-danger`, `--color-text-on-info`
- `--color-border-focus`, `--shadow-card`

## Invariants

- Zero hex colors, zero `rgba()`, zero `theme(--color-...)` calls.
- Modals use `z-30 bg-overlay shadow-dialog`; sticky headers use `z-10`.
- Reduced-motion respected globally inside `.mgr-absentee-root`.
- Multi-viewport browser visual regression: `DEFERRED_TO_HOST_RUNTIME` (waived by user).
