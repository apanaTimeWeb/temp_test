# AI Repair Scope: notifications-usage

- **Domain:** `superadmin-notifications`
- **Sub-module:** `notifications-usage`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-usage/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
