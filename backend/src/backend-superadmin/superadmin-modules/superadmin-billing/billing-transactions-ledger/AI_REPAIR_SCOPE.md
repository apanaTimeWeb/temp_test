# AI Repair Scope: billing-transactions-ledger

- **Domain:** `superadmin-billing`
- **Sub-module:** `billing-transactions-ledger`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
