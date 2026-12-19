# manager_accounts_seat_gap_report — Forbidden Rules

- Keep all seat-gap code inside `src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/`.
- Do not copy expense-ledger constants or import sibling business modules.
- Do not hardcode API URLs outside `config/manager_accounts_seat_gap_report.url_config.ts`.
- Do not expose unmasked student phone numbers in lead selector cards.
- Do not hardcode demo brand names (`Central Study Hub`) in generated WhatsApp offers.
- Do not claim automated bulk WhatsApp broadcast delivery when no backend broadcast endpoint exists.
- Do not place CSV formula-escape apostrophes outside quotes.
- Do not leak raw `error.message` or stack traces into UI banners or toasts; use `resolveSeatGapErrorMessage`.
- Do not use `window.alert`, `window.confirm`, `console.log`, `any`, `@ts-ignore`, raw hex/`rgba()` colors, undefined Tailwind tokens (`text-micro`, `shadow-xs`, `backdrop-blur-xs`, `bg-primary-soft`, `border-*-bg`, `ring-focus-ring`), or inline styles.
- Do not modify backend files or unrelated host/sibling modules.
