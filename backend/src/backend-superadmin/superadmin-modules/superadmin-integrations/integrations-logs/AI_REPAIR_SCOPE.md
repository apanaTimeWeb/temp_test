# AI Repair Scope: integrations-logs

- **Domain:** `superadmin-integrations`
- **Sub-module:** `integrations-logs`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-logs/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
