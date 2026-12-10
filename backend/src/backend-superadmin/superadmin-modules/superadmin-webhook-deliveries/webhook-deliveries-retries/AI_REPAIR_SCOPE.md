# AI Repair Scope: webhook-deliveries-retries

- **Domain:** `superadmin-webhook-deliveries`
- **Sub-module:** `webhook-deliveries-retries`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
