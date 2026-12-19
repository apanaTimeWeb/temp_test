# manager_attendance_daily — Theme Contract

## Module Stylesheet Inventory

- `components/manager_attendance_daily_styles/ManagerAttendanceDailyManager_attendance.css` (Tailwind v3 compatible).

## Semantic Token References Used

- `--color-text-primary`, `--color-text-secondary`, `--color-page`, `--color-border`, `--color-input`, `--color-surface-hover`
- `--color-info-bg`, `--color-success-bg`, `--color-success-text`, `--color-success`
- `--color-danger-bg`, `--color-danger-text`, `--color-danger`
- `--color-warning-bg`, `--color-warning-text`, `--color-warning`
- `--color-primary-subtle`, `--color-primary-text`, `--color-border-focus`

## Invariants

- Zero hex colors, zero `rgba()`, zero `theme(--color-...)` calls.
- All interactive controls meet `min-h-11` (44px) touch target baseline.
- Reduced-motion respected globally inside `.mgr-daily-att-root`.
- Multi-viewport browser visual regression: `DEFERRED_TO_HOST_RUNTIME` (waived by user).
