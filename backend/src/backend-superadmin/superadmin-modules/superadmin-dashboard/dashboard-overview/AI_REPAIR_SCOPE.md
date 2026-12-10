# AI Repair Scope: dashboard-overview

- **Domain:** `superadmin-dashboard`
- **Sub-module:** `dashboard-overview`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
