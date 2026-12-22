# manager_assets_maintenance — Forbidden Rules

- Keep all asset-maintenance code inside `src/app/frontend_manager/manager_accounts_assets/assets_maintenance/`.
- Do not import sibling business modules or role-level `ManagerLoader`.
- Do not use the singular `manager.manager_asset_maintenance` namespace in runtime code; always use `manager.manager_assets_maintenance`.
- Do not hardcode API URLs outside `config/manager_assets_maintenance.url_config.ts`.
- Do not invent fake fallbacks (`Internal Maintenance Staff`, `Asset`, `Equipment`, `Main Hall`, `Operational`).
- Do not leak raw `error.message` or stack traces into UI banners or toasts; use `resolveMaintenanceErrorMessage`.
- Do not place CSV formula-escape apostrophes outside quotes.
- Do not use undefined CSS variables (`--color-on-success/warning/danger/info`); use `--color-text-on-*`.
- Do not use `window.alert`, `window.confirm`, `console.log`, `any`, `@ts-ignore`, raw hex/`rgba()` colors, undefined Tailwind tokens, or inline styles.
- Do not modify backend files or unrelated host/sibling modules.
