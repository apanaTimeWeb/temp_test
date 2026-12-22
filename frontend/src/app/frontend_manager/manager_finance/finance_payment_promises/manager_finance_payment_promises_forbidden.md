# Forbidden Patterns — `finance_payment_promises`

- Do NOT hardcode API URLs outside `config/manager_finance_payment_promises.url_config.ts`.
- Do NOT bypass `@/lib/api` `apiFetch<T>` with raw `fetch`, `axios`, or sibling APIs.
- Do NOT introduce fake phone fallbacks (`9876543210`) or fake multi-popup bulk WhatsApp loops.
- Do NOT reintroduce Tailwind v4 syntax (`theme(--...)`, `@theme inline`, `color-mix()`). Host uses Tailwind CSS v3.4.14.
- Do NOT use `z-50` or `bg-overlay-backdrop` on feature modals/dialogs; use `z-30` and `bg-page/80`.
- Do NOT use `keepPreviousData` in TanStack Query v5 hooks.
- Do NOT leak raw `res.message` or `err.message` strings to end users.
- Do NOT bypass CSV formula-injection neutralization (`sanitizeManagerPaymentPromisesCsvCell`) or omit the UTF-8 BOM.
- Do NOT import `ManagerLoader` from parent directories or add barrel `index.ts` / `export *` re-exports.
- Do NOT add fake hidden sample disclaimers or fake disabled mutation buttons on live-wired screens.
