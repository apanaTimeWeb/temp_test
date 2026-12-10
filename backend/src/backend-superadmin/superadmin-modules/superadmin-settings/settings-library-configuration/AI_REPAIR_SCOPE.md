# AI Repair Scope: settings-library-configuration

- **Domain:** `superadmin-settings`
- **Sub-module:** `settings-library-configuration`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
