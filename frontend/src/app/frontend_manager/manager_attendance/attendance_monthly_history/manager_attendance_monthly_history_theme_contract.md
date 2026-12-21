# manager_attendance_monthly_history — Theme Portability Contract

- Uses host semantic Tailwind v3 classes (`bg-card`, `bg-page`, `bg-surface`, `bg-surface-highlight`, `bg-surface-hover`, `border-border`, `border-border-focus`, `text-primary`, `text-on-primary`, `text-text-primary`, `text-text-secondary`, `bg-primary`, `bg-primary-subtle`, `bg-success`, `bg-success-bg`, `text-success-text`, `bg-warning`, `bg-warning-bg`, `text-warning-text`, `bg-danger`, `bg-danger-bg`, `text-danger-text`, `bg-info-bg`, `text-info-text`, `bg-overlay`, `shadow-card`, `shadow-dialog`).
- Standalone stylesheet `components/manager_attendance_monthly_history_styles/ManagerAttendanceMonthlyHistoryStyles.css` **removed** (zero `.css` files, zero `.engagement-theme` / `.mgr-att-surface--*` / `.mgr-att-progress` references, zero inline `style` attributes).
- Progress bars use accessible `role="progressbar"` with native Tailwind v3 fractional width classes (`w-0`..`w-full`).
- Compatible with Tailwind CSS `^3.4.14` (zero v4 syntax, zero hardcoded color literals).
- Multi-viewport browser visual regression: `DEFERRED_TO_HOST_RUNTIME` (waived by user).
