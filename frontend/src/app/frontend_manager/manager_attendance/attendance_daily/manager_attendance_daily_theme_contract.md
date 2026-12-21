# manager_attendance_daily — Theme Contract

## Module Stylesheet Inventory

- Standalone CSS directory `components/manager_attendance_daily_styles/` **removed** (zero module-local `.css` files, zero `mgr-daily-att-*`, `mgr-att-surface--*`, `eng-att-*`, `eng-seg-*`, `eng-time-*` class references).
- Styling uses native Tailwind v3 semantic token utilities wired directly in `layout.tsx`, `ManagerAttendanceDailyKpis.tsx`, and `ManagerAttendanceDailyStudentRow.tsx`.

## Semantic Token References Used

- `bg-page`, `bg-card`, `bg-surface-hover`, `bg-input`, `text-text-primary`, `text-text-secondary`, `border-border`
- `bg-info-bg`, `bg-success-bg`, `text-success-text`, `border-success`
- `bg-danger-bg`, `text-danger-text`, `border-danger`
- `bg-warning-bg`, `text-warning-text`, `border-warning`
- `bg-primary-subtle`, `text-primary-text`, `focus-visible:ring-border-focus`

## Invariants

- Zero hex colors, zero `rgba()`, zero `theme(--color-...)` calls, zero standalone module CSS.
- All interactive controls meet `min-h-11` (44px) touch target baseline.
- Reduced-motion respected via Tailwind `motion-reduce:*` / `motion-safe:*` utilities.
- Multi-viewport browser visual regression: `DEFERRED_TO_HOST_RUNTIME` (waived by user).
