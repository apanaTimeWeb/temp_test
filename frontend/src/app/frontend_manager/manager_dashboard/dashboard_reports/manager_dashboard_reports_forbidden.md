# manager_dashboard_reports — Forbidden Rules

## Module Boundary

- Keep all reports-owned components, hooks, API clients, types, schemas, constants, utilities, locales, mocks, and tests inside `frontend_manager/manager_dashboard/dashboard_reports/`.
- Do not create barrel files (`index.ts`/`index.tsx` or `export * from`) or import sibling modules.
- Keep `ManagerDashboardReportsPage.tsx` under 300 lines; keep header controls in `ManagerDashboardReportsHeader.tsx`.

## API & Data Integrity

- Only call `GET /api/v1/manager/dashboard/reports` from `config/manager_dashboard_reports.url_config.ts` (`MANAGER_DASHBOARD_REPORTS_API.REPORTS`), backed 1:1 by `manager-dashboard-reports.controller.ts`.
- Only use `apiFetch<unknown>` — never raw `fetch`/`axios` or double-wrapped `apiFetch<ApiResponse<unknown>>`.
- Never re-introduce `keepPreviousData` or raw `response.message` in thrown errors.
- Keep MSW handlers strictly in `mocks/` and `tests/`; never fall back to fixtures in production.

## Security, Privacy, & Accessibility

- Always neutralize CSV formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).
- Never hardcode duplicate DOM `id` values in reusable table components; always use `useId()`.
- Never use `console.*`, `dangerouslySetInnerHTML`, `localStorage`, or `sessionStorage`.
- Maintain strict EN/HI parity with zero duplicate JSON keys and sync `manager.manager_reports` into `src/lib/locales/manager_merged_{en,hi}.json`.

## Styling Prohibitions

- Never use Tailwind v4 syntax (`theme(--...)`, `@theme inline`, `color-mix()`): host runs Tailwind CSS `^3.4.14`.
- Never hardcode hex colors or `rgba()` literals in module CSS or chart theme hooks; read `--chart-*` and `--color-*` tokens from `globals.css`.

## Verification Prohibitions

- Never claim live browser/API runtime verification executed when waived (`DEFERRED_TO_HOST_RUNTIME`).
- Never leave `TODO`/`FIXME`/`HACK` or fake assertions.
