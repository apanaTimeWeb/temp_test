# Forbidden Patterns — `billing_transactions`
- Zero hardcoded `/api/...` strings outside `config/superadmin_billing_transactions.url_config.ts`.
- Zero direct `apiFetch` calls inside UI components.
- Zero relative `../` imports or barrel `index.ts` files.
