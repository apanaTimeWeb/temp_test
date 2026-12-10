# AI Repair Scope: integrations-providers

- **Domain:** `superadmin-integrations`
- **Sub-module:** `integrations-providers`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
