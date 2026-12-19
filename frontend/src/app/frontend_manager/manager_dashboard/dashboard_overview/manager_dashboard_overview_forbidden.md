# manager_dashboard_overview — Forbidden Rules

## Module Boundary

- Keep all dashboard-overview-owned components, hooks, API clients, types, schemas, constants, utilities, locales, mocks, and tests inside `frontend_manager/manager_dashboard/dashboard_overview/`.
- Do not place business logic in `manager_dashboard/` root or import sibling feature modules.
- Do not create barrel files (`index.ts`/`index.tsx` or `export * from`).
- Keep `components/ManagerDashboardOverviewMain.tsx` as the orchestrator; group subviews/widgets/sections/states into `manager_dashboard_overview_*` subfolders.
- Do not create nested route `page.tsx` files inside this leaf.

## API and Data Integrity

- Only call the 5 verified backend endpoints declared in `config/manager_dashboard_overview.url_config.ts` (`MANAGER_DASHBOARD_OVERVIEW_API`), backed 1:1 by `manager-dashboard-overview.controller.ts`.
- Only use `@/lib/api` `apiFetch<unknown>` — never raw `fetch`/`axios` or double-wrapped `apiFetch<ApiResponse<unknown>>`.
- Do not re-introduce `keepPreviousData` (prevents cross-branch/period stale data leaks).
- Do not fall back to mock/sample payloads in production error states; MSW handlers remain strictly inside `mocks/` and `tests/`.
- Do not hardcode magic HTTP status numbers; use typed `HTTP_STATUS` constants.

## Security, Privacy, and UX

- Always mask member phone numbers with `maskManagerDashboardPhone`.
- Never open `https://wa.me/` without validating at least 10 numeric digits; always pass `noopener,noreferrer` and set `popup.opener = null`.
- Never send confirmation toast text (`birthdays_wish_sent`) as the outgoing WhatsApp greeting; use `birthdays_greeting_message`.
- Never use `console.*`, `dangerouslySetInnerHTML`, `localStorage`, or `sessionStorage`.
- Never hardcode user-facing English strings or `aria-label` values; maintain strict EN/HI parity and sync `manager.manager_dashboard` into `src/lib/locales/manager_merged_{en,hi}.json`.

## Styling Prohibitions

- Never use Tailwind v4 syntax (`theme(--...)`, `@theme inline`, `color-mix()`): the host runs Tailwind CSS `^3.4.14`.
- Never use raw hex colors, `rgba()` literals, `z-50`, `bg-overlay-backdrop`, or `bg-warning`/`text-warning` directly on `*-bg` surfaces (use `text-warning-text`/`text-info-text`).

## Verification Prohibitions

- Never claim live browser/API runtime verification executed when it was waived (`DEFERRED_TO_HOST_RUNTIME`).
- Never leave `TODO`/`FIXME`/`HACK` or fabricated assertions in source or tests.
