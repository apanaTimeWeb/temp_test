# Forbidden Patterns — `billing_revenue_reports`
- Zero hardcoded `/api/...` strings outside `config/superadmin_billing_revenue_reports.url_config.ts`.
- Zero direct `apiFetch` calls or hardcoded sample arrays inside UI components.
- Zero relative `../` imports or barrel `index.ts` files.
