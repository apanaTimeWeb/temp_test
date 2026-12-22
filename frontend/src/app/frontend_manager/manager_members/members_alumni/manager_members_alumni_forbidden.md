# manager_members_alumni — Forbidden Rules

## Module Boundary
- Keep all alumni components, hooks, API clients, types, schemas, constants, utils, locales, mocks, and tests inside `frontend/src/app/frontend_manager/manager_members/members_alumni/`.
- Do not mount admission workflows (`ManagerMembersAlumniAdmissionForm`) inside `members_alumni/`.
- Do not import sibling feature modules, `ManagerLoader`, or other roles.
- Do not create barrel files (`index.ts`, `export * from`) or nested `page.tsx`.

## Contract & Security Rules
- Always send `Idempotency-Key` on `POST` and `DELETE` alumni mutations; never regenerate the key mid-retry before success.
- Do not use `keepPreviousData` or leak raw `res.message` / `err.message` into production UI toasts.
- Do not call `writeStoredJsonList` or `settleAndRefundDepositInLedger` from production components.
- Preserve `data-testid` attributes checked by `ManagerMembersAlumniAuditRegression.test.ts` and `ALM-${Date.now()` ID format.
- Do not weaken CSV formula neutralization (`\t`, `\r`, `\n`, `\u0000-\u0020`, `\uFEFF`).

## Styling & Accessibility Rules
- Zero Tailwind v4 `theme(--...)`, `@theme inline`, `color-mix()`, hardcoded hex, or `rgba()` literals.
- Modals use `z-30`, `bg-page/80`, `bg-overlay`, Escape handling, and focus restoration; destructive confirm buttons use `bg-danger text-on-danger`.
- All form fields require `htmlFor`/`id` association via `useId()`, `min-h-11` targets, and WCAG AA contrast tokens.
