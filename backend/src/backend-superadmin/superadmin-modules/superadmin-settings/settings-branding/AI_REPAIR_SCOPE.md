# AI Repair Scope: settings-branding

- **Domain:** `superadmin-settings`
- **Sub-module:** `settings-branding`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
