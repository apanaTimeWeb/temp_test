# Forbidden Patterns — `finance_security_deposits`

- Do NOT hardcode API URLs outside `config/manager_finance_security_deposits.url_config.ts`.
- Do NOT bypass `@/lib/api` `apiFetch<T>` with raw `fetch`, `axios`, or sibling APIs.
- Do NOT skip executing `deductDeposit` when optional damage deduction is enabled inside the refund modal.
- Do NOT reintroduce Tailwind v4 syntax (`theme(--...)`, `@theme inline`, `color-mix()`). Host uses Tailwind CSS v3.4.14.
- Do NOT use `z-50`, `bg-overlay-backdrop`, or `bg-card` on modal shells; use `z-30`, `bg-page/80`, and `bg-overlay`.
- Do NOT pair `bg-danger` with default/dark foreground text; always pair with `text-on-danger`.
- Do NOT use `keepPreviousData` in TanStack Query v5 hooks.
- Do NOT leak raw `res.message` or `err.message` strings to end users.
- Do NOT bypass CSV formula-injection neutralization or omit the UTF-8 BOM.
- Do NOT leave hidden fake sample disclaimers or fake disabled export buttons on live-wired screens.
