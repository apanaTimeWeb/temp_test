# manager_members_directory — Forbidden Rules

## Module Boundary
- Keep all directory components, hooks, API clients, schemas, types, utils, locales, mocks, and tests inside `frontend/src/app/frontend_manager/manager_members/members_directory/`.
- Do not import sibling feature modules, `ManagerLoader`, or other roles.
- Do not create barrel files (`index.ts`, `export * from`) or nested `page.tsx`.

## Contract & Data Rules
- Always send retry-safe `Idempotency-Key` on `PATCH /:id`, `PATCH /:id/status`, and `POST /:id/graduate`; clear only inside `onSuccess`.
- Do not use `keepPreviousData`, raw `res.message`/`err.message` leaks, or fake attendance/KPI figures.
- Do not use invalid classes (`text-text-text-secondary`, `bg-input-bg`, `z-60`, `accent-*`), `rgba()`, `z-50`, `bg-overlay-backdrop`, or UTF-8 BOM.
- Keep `ExtendedCards` linked to `attendance_daily` without hardcoded sample metrics.
