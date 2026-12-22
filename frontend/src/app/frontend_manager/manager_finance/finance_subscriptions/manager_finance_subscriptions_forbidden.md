# Forbidden Patterns — `finance_subscriptions`

- Do NOT hardcode API URLs outside `config/manager_finance_subscriptions.url_config.ts`.
- Do NOT bypass `@/lib/api` `apiFetch<T>` with raw `fetch`, `axios`, or sibling APIs.
- Do NOT emit fake SMS/Email dispatched success toasts without verified backend endpoints.
- Do NOT import `ManagerLoader` from parent role root; use Lucide `Loader2`.
- Do NOT reintroduce Tailwind v4 syntax (`theme(--...)`, `@theme inline`, `color-mix()`). Host uses Tailwind CSS v3.4.14.
- Do NOT use `z-50`, `bg-overlay-backdrop`, or `bg-card` on modal shells; use `z-30`, `bg-page/80`, and `bg-overlay`.
- Do NOT use `text-primary` for body copy or `bg-success text-on-primary`; use `text-text-primary` and `bg-success text-on-success`.
- Do NOT use `keepPreviousData` in TanStack Query v5 hooks.
- Do NOT leak raw `res.message` or `err.message` strings to end users.
- Do NOT leave hidden fake sample disclaimers or hidden disabled buttons on live-wired screens.
