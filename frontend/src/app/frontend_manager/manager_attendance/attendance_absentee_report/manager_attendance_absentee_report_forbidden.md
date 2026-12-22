# manager_attendance_absentee_report — Forbidden Rules

- Keep all owned code, styles, locales, mocks, schemas, types, hooks, and tests inside `attendance_absentee_report/`.
- Do not send composite strings (`${id}:${uuid}`) as `Idempotency-Key`; always send a pure UUIDv4.
- Do not display raw parent phone numbers in tables, modals, cards, or toasts; always mask with `maskAbsenteePhone()`.
- Do not use Tailwind v4 `theme(--color-...)` syntax, hardcoded hex colors, or `rgba()` glows in CSS.
- Do not leak raw `error.message`, SQL details, or stack traces to UI or toasts.
- Do not use `placeholderData: keepPreviousData` across tenant/branch/user scopes.
- Do not hardcode demo branding (`Central Library`) or fake defaults (`Student`, `Morning`, `10 Days`).
- Do not use unapproved Tailwind tokens (`text-micro`, `shadow-xs`, `backdrop-blur-xs`, `bg-primary-soft`, `ring-focus-ring`, `bg-overlay-backdrop`).
- Do not claim live runtime/browser verification passed unless executed (`DEFERRED_TO_HOST_RUNTIME`).
