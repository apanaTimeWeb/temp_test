# Manager Staff Attendance — Forbidden Patterns

- Do NOT slice raw UTC timestamps with `.slice(11, 16)` for display.
- Do NOT generate `Idempotency-Key` inside `manager_attendance_staff.api.ts` (must be created once per user intent in `useRef`).
- Do NOT use unscoped inline TanStack Query keys missing `tenantId`, `branchId`, or `userId`.
- Do NOT trust client-supplied `daysCount` on `POST /leaves` or allow `CHECK_OUT` without an active open check-in row.
- Do NOT use `INNER JOIN public.admin_staff` for attendance or leave history (drops deleted staff records).
- Do NOT hardcode hex/RGB/raw Tailwind palette classes or fake `0` KPIs when queries error.
- Do NOT invent fake queries against nonexistent `admin_holidays` or payroll tables.
