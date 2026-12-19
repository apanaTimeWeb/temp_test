# Admin Accounts Financial Reports — Theme Contract

- **Tailwind Version:** v3.4 (`frontend/tailwind.config.js`).
- **Approved Surface & Border Tokens:** `bg-card`, `bg-input`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `bg-primary`, `hover:bg-primary-hover`, `bg-primary-subtle`, `border-border`, `border-border-focus`, `border-primary`, `border-danger`, `border-success`, `border-warning`, `border-info`.
- **Approved Text & Focus Tokens:** `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-success-text`, `text-danger-text`, `text-warning-text`, `text-info-text`, `focus-visible:ring-border-focus`.
- **Approved Typography Scale:** `text-xs`, `text-sm`, `text-base`, `text-2xl`, `text-3xl`, `text-4xl`.
- **Chart CSS Variables:** `var(--chart-success)`, `var(--chart-danger)`, `var(--chart-primary)`, `var(--chart-grid)`, `var(--text-secondary)`.
- **KPI Surface & Progress Utilities:** `admin-kpi-surface--{success,danger,primary}` and CSP-safe `admin-dynamic-width-{0..100}` defined in host `application_infrastructure.css`.
- **Documented Hex Exception:** Standalone printable A4 HTML (`AdminAccountsFinancialReportsPrintHtml.ts`) and Excel XML/HTML export (`AdminAccountsFinancialReportsSpreadsheet.ts`) contain inline hex colors solely because exported `.xls` files and detached print documents do not load app theme CSS variables.
- **Motion & Touch Targets:** All interactive controls maintain `min-h-11` (≥ 44px) and wrap animations/transitions with `motion-safe:`.
