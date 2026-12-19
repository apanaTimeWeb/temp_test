# manager_attendance_daily — Forbidden Rules

- Keep all owned code, styles, locales, mocks, schemas, types, hooks, and tests inside `attendance_daily/`.
- Do not import `ManagerLoader` from parent role directories; use Lucide `Loader2`.
- Do not use Tailwind v4 `theme(--color-...)`, hardcoded hex colors, or `rgba()` glows in CSS.
- Do not leak raw `error.message`, SQL details, or stack traces to UI or toasts.
- Do not use `placeholderData: keepPreviousData` across tenant/branch/user scopes.
- Do not use fake fallbacks (`overstayMinutes || 90`, `'14:00 (2:00 PM)'`, `'Student'`, `'Morning'`, `'Unassigned'`).
- Do not show fake dispatch success toasts for actions without a backing endpoint.
- Do not exceed backend `bulk-mark` `ArrayMaxSize(200)` limit.
- Do not use unapproved Tailwind tokens (`shadow-2xs`, `shadow-xs`, `text-micro`, `bg-primary-soft`, `ring-focus-ring`, `bg-info-subtle`, `bg-success-subtle`).
- Do not claim live runtime/browser verification passed unless executed (`DEFERRED_TO_HOST_RUNTIME`).
