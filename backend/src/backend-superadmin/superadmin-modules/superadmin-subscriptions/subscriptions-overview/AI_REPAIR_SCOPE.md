# AI Repair Scope: subscriptions-overview

- **Domain:** `superadmin-subscriptions`
- **Sub-module:** `subscriptions-overview`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
