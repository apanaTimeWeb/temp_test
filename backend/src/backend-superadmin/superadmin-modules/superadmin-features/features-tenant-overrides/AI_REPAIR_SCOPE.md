# AI Repair Scope: features-tenant-overrides

- **Domain:** `superadmin-features`
- **Sub-module:** `features-tenant-overrides`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
