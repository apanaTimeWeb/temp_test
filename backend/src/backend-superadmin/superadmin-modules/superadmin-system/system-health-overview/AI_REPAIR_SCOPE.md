# AI Repair Scope: system-health-overview

- **Domain:** `superadmin-system`
- **Sub-module:** `system-health-overview`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
