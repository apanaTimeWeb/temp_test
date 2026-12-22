# manager_finance_trust_scores — Forbidden Rules

## Module Boundary
- Keep all trust-scores components, hooks, API clients, types, schemas, utils, locales, mocks, and tests inside `frontend/src/app/frontend_manager/manager_finance/finance_trust_scores/`.
- Do not import sibling feature modules, `ManagerLoader`, or other roles (`frontend_admin`, `frontend_student`, etc.).
- Do not create barrel files (`index.ts`, `export * from`) or nested `page.tsx`.

## Contract & Data Rules
- Do not invent mutation endpoints — this submodule is strictly read-only (`3 GET` endpoints verified in backend controller).
- Do not use `keepPreviousData`, raw `res.message` / `err.message` leaks, or fake/demo fallback records in production hooks.
- Do not mount hidden fake sample warnings or disabled placeholder action buttons when live backend reads are wired.
- Do not weaken CSV formula neutralization (`\t`, `\r`, `\n`, `\u0000-\u0020`, `\uFEFF` prefixes before `=`, `+`, `-`, `@`).

## Styling & Accessibility Rules
- Do not use Tailwind v4 syntax (`theme(--...)`, `@theme inline`, `color-mix()`), hardcoded hex/rgba literals, `z-50`, or `bg-overlay-backdrop` in module CSS or TSX.
- Do not use static duplicate DOM `id`s (use `useId()`), raw emojis for UI icons (use Lucide), or `text-danger`/`text-success` directly on tinted backgrounds (use `text-danger-text`, `text-success-text`, `text-warning-text`).
- Do not claim live runtime verification when waived (`DEFERRED_TO_HOST_RUNTIME`).
