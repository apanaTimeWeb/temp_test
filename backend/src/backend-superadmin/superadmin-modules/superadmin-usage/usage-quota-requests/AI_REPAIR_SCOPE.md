# AI Repair Scope: usage-quota-requests

- **Domain:** `superadmin-usage`
- **Sub-module:** `usage-quota-requests`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
