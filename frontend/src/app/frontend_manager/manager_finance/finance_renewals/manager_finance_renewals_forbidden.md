# Forbidden Patterns — `finance_renewals`

- Do NOT hardcode API URLs outside `config/manager_finance_renewals.url_config.ts`.
- Do NOT bypass `@/lib/api` `apiFetch<T>` with raw `fetch`, `axios`, or sibling APIs.
- Do NOT introduce fake phone fallbacks (`98765432xx`) or fake SMS/Email/CSV-import success toasts without verified backend endpoints.
- Do NOT invent hardcoded renewal fee fallbacks (`120000`) when member `due` is missing/zero.
- Do NOT reintroduce Tailwind v4 syntax (`theme(--...)`, `@theme inline`, `color-mix()`). Host uses Tailwind CSS v3.4.14.
- Do NOT use `z-50`, `bg-overlay-backdrop`, or `bg-card` on modal shells; use `z-30`, `bg-page/80`, and `bg-overlay`.
- Do NOT use `keepPreviousData` in TanStack Query v5 hooks.
- Do NOT leak raw `res.message` or `err.message` strings to end users.
- Do NOT bypass CSV formula-injection neutralization or omit the UTF-8 BOM.
- Do NOT use static duplicate DOM `id`s in tables/forms; use React `useId()`.
