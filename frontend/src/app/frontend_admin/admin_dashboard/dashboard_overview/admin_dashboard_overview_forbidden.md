# admin_dashboard_dashboard_overview — Forbidden Patterns

## Allowed dependency boundary
- This submodule may import only its own files, React/Next.js primitives, `lucide-react`, `next-intl`, `@tanstack/react-query`, `@tanstack/react-virtual`, `sonner`, `zod`, and the 7 documented host/shell contracts listed in `contracts/host-stubs.d.ts`.
- Sibling submodules (including `dashboard_reports`) and other roles (`frontend_manager`, `frontend_superadmin`) must never be imported.

## Prohibitions
- Do not create parent shared folders (`admin_dashboard/common/`, `admin_dashboard/shared/`, `admin_dashboard/components/`).
- Do not add extra exports beyond `ADMIN_DASHBOARD_OVERVIEW_ROUTES` and `ADMIN_DASHBOARD_OVERVIEW_API` in `config/admin_dashboard_overview.url_config.ts`.
- Do not import from components inside hooks (`Hooks -> Component` forbidden); place shared types in `types/admin_dashboard_overview.types.ts`.
- Do not create barrel files (`index.ts`, `*Facade.ts`, `*Export.ts`).
- Do not use nonexistent Tailwind v3 classes (`text-micro`, `text-purple`, `admin-dynamic-width-*`, `text-section-title`, `text-body`) or arbitrary bracket values (`min-w-[160px]`, `bg-[var(--*)]`).
- Do not hardcode English UI strings, ARIA labels, bottleneck labels, or raw JS/5xx error messages outside `locales/admin_dashboard_overview_{en,hi}.json`.
- Do not hardcode `/ 100` for currency minor units — always use `convertMinorToMajor()` or `formatAdminDashboardCurrencyMinor()`.
- Do not leak stale cross-branch/tenant data via unconditional `keepPreviousData`; always gate `placeholderData` by `buildDashboardScopeKey()`.
- Do not add fake KPI trend percentages, demo fallback records, or `branches.length || 1` invented counts.
- Do not place MSW fixtures or mock data inside runtime components, hooks, or constants.
- Do not remove the accessible `Library destinations` landmark links or the `role="status"` disclosure.
- Do not log PII, credentials, access tokens, or secrets.

## Route taxonomy
The physical leaf folder is `dashboard_overview`; internal source files, schemas, types, constants, mocks, and docs use the `AdminDashboardOverview` / `admin_dashboard_overview` canonical prefix.
