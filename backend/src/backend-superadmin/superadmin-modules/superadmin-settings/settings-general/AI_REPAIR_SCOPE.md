# AI Repair Scope: settings-general

- **Domain:** `superadmin-settings`
- **Sub-module:** `settings-general`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
