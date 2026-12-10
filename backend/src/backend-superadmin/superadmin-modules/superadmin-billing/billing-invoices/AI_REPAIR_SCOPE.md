# AI Repair Scope: billing-invoices

- **Domain:** `superadmin-billing`
- **Sub-module:** `billing-invoices`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
