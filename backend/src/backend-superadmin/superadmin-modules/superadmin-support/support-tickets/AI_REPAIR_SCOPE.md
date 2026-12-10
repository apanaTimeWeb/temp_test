# AI Repair Scope: support-tickets

- **Domain:** `superadmin-support`
- **Sub-module:** `support-tickets`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
