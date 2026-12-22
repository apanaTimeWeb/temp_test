# manager_members_enquiries — Forbidden Rules

## Module Boundary
- Keep all enquiries components, hooks, API clients, schemas, types, constants, utils, locales, mocks, and tests inside `frontend/src/app/frontend_manager/manager_members/members_enquiries/`.
- Do not expose PII (name, phone, smartId) in `ADMISSION_CONVERSION` URLs or `AddPage` `data-route-*` attributes.
- Do not import sibling feature modules, `ManagerLoader`, or other roles.
- Do not create barrel files (`index.ts`, `export * from`) or nested `page.tsx`.

## Contract & Security Rules
- Always send retry-safe `Idempotency-Key` on `POST`, `PATCH`, `DELETE`, and `bulk-delete` mutations; clear only inside `onSuccess`.
- Do not use `keepPreviousData` or leak raw `err.message` in production UI hooks/pages.
- Do not weaken CSV formula neutralization (`\t`, `\r`, `\n`, `\u0000-\u0020`, `\uFEFF`).

## Styling & Accessibility Rules
- Zero Tailwind v4 `theme(--...)`, `@theme inline`, `color-mix()`, `rgba()`, or hex literals.
- Modals use Elevation Layer 3 (`z-30`, `bg-page/80`, `bg-overlay`); destructive buttons use `bg-danger text-on-danger`; success buttons use `bg-success text-on-success`.
