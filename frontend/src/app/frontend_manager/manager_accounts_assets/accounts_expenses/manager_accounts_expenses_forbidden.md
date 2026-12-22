# manager_accounts_expenses — Forbidden Rules

- Keep all expense-ledger code inside `src/app/frontend_manager/manager_accounts_assets/accounts_expenses/`.
- Do not import sibling business modules, role-level `ManagerLoader`, or parent business buckets.
- Do not hardcode API URLs outside `config/manager_accounts_expenses.url_config.ts`.
- Do not allow single-click deletion of expense vouchers; always route through `ManagerAccountsExpensesDeleteConfirmModal`.
- Do not invent fake fallback values (`Manager`, `Manager Counter`, `Branch Counter`) when API fields are `null` or empty.
- Do not mutate `description` by appending `(Bill #...)`; pass `voucherNo` separately matching `CreateManagerExpenseDto`.
- Do not leak raw `error.message` or stack traces into UI banners or toasts; always use `resolveExpensesErrorMessage`.
- Do not place CSV formula-escape apostrophes outside quotes.
- Do not use `window.alert`, `window.confirm`, `console.log`, `any`, `@ts-ignore`, raw hex/`rgba()` colors, undefined Tailwind tokens (`text-micro`, `shadow-xs`, `backdrop-blur-xs`, `text-destructive`, `border-*-bg`), or inline `style` / `cellStyle`.
- Do not modify backend files or unrelated host/sibling modules.
