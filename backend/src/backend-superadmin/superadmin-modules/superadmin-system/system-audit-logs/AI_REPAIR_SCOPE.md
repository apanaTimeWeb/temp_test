# AI Repair Scope: system-audit-logs

- **Domain:** `superadmin-system`
- **Sub-module:** `system-audit-logs`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
