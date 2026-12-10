# AI Repair Scope: usage-overview

- **Domain:** `superadmin-usage`
- **Sub-module:** `usage-overview`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
