# manager_attendance_monthly_history — Forbidden Rules

- Do not import runtime components, hooks, stores, fixtures, or utilities from sibling attendance submodules (`attendance_daily`, `attendance_absentee_report`, `attendance_qr_scanner`).
- Do not nest sub-submodules inside `attendance_monthly_history/`.
- Do not call unverified or nonexistent backend endpoints (such as `GET /:id`). Only `LIST` and `EXPORT_CSV` are verified against `ManagerAttendanceMonthlyHistoryQueryController`.
- Do not fabricate synthetic daily attendance logs, punch times, study hours, or verification methods when `monthlySummary` is missing.
- Do not use `keepPreviousData` across tenant, branch, user, or month scope changes.
- Do not trigger toast notifications inside TanStack Query `queryFn` or expose raw backend error strings to end users.
- Do not use Tailwind v4 `theme(--color-*)` syntax, undefined utility tokens, hardcoded color literals, or emoji icons in UI controls.
- Do not import mocks or fixtures into production runtime modules.
