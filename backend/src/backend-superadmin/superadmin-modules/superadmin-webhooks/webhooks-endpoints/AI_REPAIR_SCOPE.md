# AI Repair Scope: webhooks-endpoints

- **Domain:** `superadmin-webhooks`
- **Sub-module:** `webhooks-endpoints`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
