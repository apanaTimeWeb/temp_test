# AI Repair Scope: subscriptions-active-subscribers

- **Domain:** `superadmin-subscriptions`
- **Sub-module:** `subscriptions-active-subscribers`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
