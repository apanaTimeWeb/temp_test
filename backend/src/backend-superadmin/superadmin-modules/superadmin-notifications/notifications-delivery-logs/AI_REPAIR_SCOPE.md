# AI Repair Scope: notifications-delivery-logs

- **Domain:** `superadmin-notifications`
- **Sub-module:** `notifications-delivery-logs`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-delivery-logs/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
