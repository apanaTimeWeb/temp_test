# manager_attendance_absentee_report — Theme Contract

## Module Stylesheet Inventory

- Standalone CSS directory `components/manager_attendance_absentee_report_styles/` **removed** (zero module-local `.css` files, zero `mgr-absentee-*` class references).
- Styling uses native Tailwind v3 semantic token utilities wired directly in `layout.tsx`, `ManagerAttendanceAbsenteeKpis.tsx`, `ManagerAttendanceAbsenteeTimeHorizonBar.tsx`, and `ManagerAttendanceAbsenteeToolbar.tsx`.

## Semantic Token References Used

- `bg-page`, `bg-surface`, `text-text-primary`, `text-text-secondary`, `border-border`
- `bg-info-bg`, `bg-danger-bg`, `bg-warning-bg`, `bg-success-bg`
- `text-primary`, `text-warning`, `text-success`, `text-danger`, `text-info`, `text-purple-text`
- `bg-primary text-text-on-primary`, `bg-warning text-text-on-warning`, `bg-success text-text-on-success`, `bg-danger text-text-on-danger`, `bg-info text-text-on-info`
- `focus-visible:ring-border-focus`, `shadow-card`

## Invariants

- Zero hex colors, zero `rgba()`, zero `theme(--color-...)` calls, zero standalone module CSS.
- Modals use `z-30 bg-overlay shadow-dialog`; sticky headers use `z-10`.
- Reduced-motion respected via Tailwind `motion-reduce:*` utilities.
- Multi-viewport browser visual regression: `DEFERRED_TO_HOST_RUNTIME` (waived by user).
